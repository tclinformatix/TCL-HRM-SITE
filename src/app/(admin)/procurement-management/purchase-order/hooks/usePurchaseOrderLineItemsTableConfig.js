import React, { useMemo } from 'react'
import { Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import { computeApiLine, computeLine, round3 } from '../utils/poCalculations'
import {
  LineTotalWithReceipt,
  SignedHeader,
  StockUnitCost,
  TaxCell,
} from '../components/PoCalculationParts'

const GROSS_HINT = 'Quantity × unit price — the amount before VAT, AIT and discount.'
const VAT_HINT = "VAT at this line's own rate, charged on the gross amount less the line discount."
const AIT_HINT = "Advance income tax withheld from the supplier at this line's own rate, on the gross amount less the line discount."
const DISCOUNT_HINT = 'Flat discount on this line, taken off before VAT and AIT. PO-level deductions are adjustments, in the Financial Summary.'
const STOCK_COST_HINT = 'Per unit, as it will be valued in stock: discounted price plus this line\'s share of PO adjustments that are part of item cost.'

// Stored amounts are the source of truth for saved lines; only the gross is derived.
const storedCalc = (row) => ({
  ...computeApiLine(row),
  vat: round3(row.value_added_tax_amount),
  ait: round3(row.advance_income_tax_amount),
  total: round3(row.line_total),
})

const ItemCell = ({ name, sku }) => (
  <div className="d-flex flex-column">
    <span className="fw-medium text-dark">{name || '—'}</span>
    {sku && <span className="font-monospace text-muted" style={{ fontSize: '0.7rem' }}>{sku}</span>}
  </div>
)

const PctInput = ({ value, onChange, disabled, lockedBy, placeholder }) => (
  <div className="d-flex flex-column align-items-end gap-1">
    <div className="input-group input-group-sm" style={{ width: 96 }}>
      <Form.Control
        type="number"
        step="0.001"
        min="0.000"
        size="sm"
        value={value}
        onChange={onChange}
        disabled={disabled || !!lockedBy}
        placeholder={placeholder}
        className="text-end"
      />
      <span className="input-group-text px-1">%</span>
    </div>
    {lockedBy && (
      <span className="text-muted d-inline-flex align-items-center gap-1" style={{ fontSize: '0.65rem' }}>
        <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" />
        via {lockedBy}
      </span>
    )}
  </div>
)

// Item and unit are fixed on lines that come from a requisition / raised requisition / CS;
// only a Direct Purchase line (or a new row) can change them. Mirrors the API rule.
const canChangeItem = (row, creationMode) =>
  row.id === 'new' || (creationMode === 'direct' && !row.tagged_requisition_line && !row.source_comparison_award)

const LockedHint = () => (
  <span className="text-muted d-inline-flex align-items-center gap-1" style={{ fontSize: '0.65rem' }}>
    <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" />
    from requisition
  </span>
)

const LiveAmount = ({ sign, value }) => (
  <span className={`font-monospace fs-12 ${value ? (sign === '+' ? 'text-success' : 'text-danger') : 'text-muted'}`}>
    {value ? `${sign} ` : ''}{formatAmount(value)}
  </span>
)

export const usePurchaseOrderLineItemsTableConfig = ({
  editingLineItemId,
  lineItemIdVal,
  setLineItemIdVal,
  itemOptions,
  itemDropdown = {},
  lineQty,
  setLineQty,
  uomOptions,
  uomDropdown = {},
  lineUnitIdVal,
  setLineUnitIdVal,
  lineUnitPrice,
  setLineUnitPrice,
  lineVatPercent,
  setLineVatPercent,
  lineAitPercent,
  setLineAitPercent,
  lineDiscount,
  setLineDiscount,
  lineChallanId,
  setLineChallanId,
  shopBills,
  lineDesc,
  setLineDesc,
  submitting,
  linesEditable,
  creationMode,
  lineItemCan,
  record,
  handleStartEditRow,
  handleStartDeleteLineItem,
  handleViewLineItemHistory,
  // Excluded lines props
  isAllSelected,
  handleSelectAllToggle,
  actionLoading,
  selectedExcludedIds,
  handleRowSelectToggle,
  excludedRowEdits,
  handleExcludedRowEdit,
}) => {
  const currency = record?.purchase_currency_code || ''
  const defaultVat = record?.default_value_added_tax_percentage
  const defaultAit = record?.default_advance_income_tax_percentage

  // Live figures for the row being edited — same formula the backend applies on save.
  const liveCalc = useMemo(
    () => computeLine({
      qty: lineQty,
      unitPrice: lineUnitPrice,
      vatPct: lineVatPercent,
      aitPct: lineAitPercent,
      discount: lineDiscount,
    }),
    [lineQty, lineUnitPrice, lineVatPercent, lineAitPercent, lineDiscount]
  )

  // An employee-paid purchase has no single supplier: each line names the shop
  // whose bill it was bought under, so the column only appears for those.
  const isEmployeeSettled = record?.settlement_mode === 'EMPLOYEE'
  const shopBillOptions = useMemo(
    () => (shopBills || []).map((bill) => ({
      value: String(bill.id),
      label: `${bill.shop_name || 'Shop'} — ${bill.document_no || bill.challan_no || bill.invoice_no || 'No challan'}`,
    })),
    [shopBills]
  )

  const columns = useMemo(() => [
    ...(isEmployeeSettled ? [{
      key: 'shop_name',
      label: 'Shop bill',
      width: '170px',
      render: (val, row) => editingLineItemId === row.id ? (
        <div style={{ minWidth: '170px' }}>
          <UniversalSearchableDropdown
            options={shopBillOptions}
            value={lineChallanId}
            onChange={(e) => setLineChallanId(e.target.value)}
            placeholder="Select shop bill..."
            showIcon={false}
            required
            disabled={submitting}
          />
        </div>
      ) : (
        <div className="d-flex flex-column" style={{ minWidth: '150px' }}>
          <span className="text-dark fw-medium">{row.shop_name || '—'}</span>
          <span className="font-monospace text-muted" style={{ fontSize: '0.7rem' }}>
            {row.challan_document_no || row.challan_no || row.challan_invoice_no || 'No challan'}
          </span>
        </div>
      ),
    }] : []),
    {
      key: 'item_name',
      label: 'Item',
      render: (val, row) => {
        if (editingLineItemId === row.id && !canChangeItem(row, creationMode)) {
          return (
            <div className="d-flex flex-column" style={{ minWidth: '170px' }}>
              <ItemCell name={row.item_name} sku={row.item_sku} />
              <LockedHint />
            </div>
          )
        }
        if (editingLineItemId === row.id) {
          return (
            <div style={{ minWidth: '170px' }}>
              <UniversalSearchableDropdown
                {...itemDropdown}
                options={itemOptions}
                value={lineItemIdVal}
                initialLabel={row.item_name ? (row.item_sku ? `${row.item_name} (${row.item_sku})` : row.item_name) : null}
                onChange={(e) => setLineItemIdVal(e.target.value)}
                placeholder="Select item..."
                showIcon={false}
                required
                disabled={submitting}
              />
              {row.item_sku && <span className="font-monospace text-muted" style={{ fontSize: '0.7rem' }}>{row.item_sku}</span>}
            </div>
          )
        }
        return <ItemCell name={row.item_name} sku={row.item_sku} />
      }
    },
    {
      key: 'ordered_quantity',
      label: 'Ordered Qty',
      align: 'end',
      width: '120px',
      render: (val, row) => {
        if (editingLineItemId === row.id) {
          return (
            <div style={{ minWidth: '100px' }}>
              <Form.Control
                type="number"
                step="0.001"
                min="0.001"
                size="sm"
                value={lineQty}
                onChange={(e) => setLineQty(e.target.value)}
                disabled={submitting}
                placeholder="Qty"
                required
                className="text-end"
              />
              <div className="mt-1">
                {canChangeItem(row, creationMode) ? (
                  <UniversalSearchableDropdown
                    {...uomDropdown}
                    options={uomOptions}
                    value={lineUnitIdVal}
                    initialLabel={row.unit_name ? (row.unit_symbol ? `${row.unit_name} (${row.unit_symbol})` : row.unit_name) : null}
                    onChange={(e) => setLineUnitIdVal(e.target.value)}
                    placeholder="Unit"
                    showIcon={false}
                    required
                    compact
                    disabled={submitting}
                  />
                ) : (
                  <span className="text-muted small">{row.unit_symbol || row.unit_name || '—'}</span>
                )}
              </div>
            </div>
          )
        }
        const unitSymbol = row.unit_symbol || ''
        return (
          <span className="fw-semibold text-dark text-nowrap">
            {Number(row.ordered_quantity ?? 0).toFixed(3)} {unitSymbol && <span className="text-muted small fw-normal">({unitSymbol})</span>}
          </span>
        )
      }
    },
    {
      key: 'unit_price',
      label: <SignedHeader sign="×">Unit Price</SignedHeader>,
      align: 'end',
      width: '110px',
      render: (val, row) => {
        if (editingLineItemId === row.id) {
          return (
            <Form.Control
              type="number"
              step="0.001"
              min="0.000"
              size="sm"
              value={lineUnitPrice}
              onChange={(e) => setLineUnitPrice(e.target.value)}
              disabled={submitting}
              placeholder="Price"
              required
              className="text-end"
              style={{ width: '100px' }}
            />
          )
        }
        return <span className="text-muted font-monospace">{formatAmount(row.unit_price ?? 0)}</span>
      }
    },
    {
      key: 'gross_amount',
      label: <SignedHeader sign="=" hint={GROSS_HINT}>Gross Amount</SignedHeader>,
      align: 'end',
      width: '120px',
      render: (val, row) => {
        const gross = editingLineItemId === row.id ? liveCalc.gross : computeApiLine(row).gross
        return <span className="fw-semibold text-dark font-monospace">{formatAmount(gross)}</span>
      }
    },
    {
      key: 'value_added_tax_amount',
      label: <SignedHeader sign="+" hint={VAT_HINT}>VAT</SignedHeader>,
      align: 'end',
      width: '110px',
      render: (val, row) => {
        if (editingLineItemId === row.id) {
          return (
            <div className="d-flex flex-column align-items-end gap-1">
              <PctInput
                value={lineVatPercent}
                onChange={(e) => setLineVatPercent(e.target.value)}
                disabled={submitting}
                lockedBy={row.vat_code}
                placeholder="VAT"
              />
              <LiveAmount sign="+" value={liveCalc.vat} />
            </div>
          )
        }
        return (
          <TaxCell
            kind="VAT"
            sign="+"
            rate={row.value_added_tax_percentage}
            amount={round3(row.value_added_tax_amount)}
            defaultRate={defaultVat}
            taxCode={row.vat_code}
          />
        )
      }
    },
    {
      key: 'advance_income_tax_amount',
      label: <SignedHeader sign="−" hint={AIT_HINT}>AIT (withheld)</SignedHeader>,
      align: 'end',
      width: '110px',
      render: (val, row) => {
        if (editingLineItemId === row.id) {
          return (
            <div className="d-flex flex-column align-items-end gap-1">
              <PctInput
                value={lineAitPercent}
                onChange={(e) => setLineAitPercent(e.target.value)}
                disabled={submitting}
                lockedBy={row.ait_code}
                placeholder="AIT"
              />
              <LiveAmount sign="−" value={liveCalc.ait} />
            </div>
          )
        }
        return (
          <TaxCell
            kind="AIT"
            sign="−"
            rate={row.advance_income_tax_percentage}
            amount={round3(row.advance_income_tax_amount)}
            defaultRate={defaultAit}
            taxCode={row.ait_code}
          />
        )
      }
    },
    {
      key: 'discount_amount',
      label: <SignedHeader sign="−" hint={DISCOUNT_HINT}>Discount</SignedHeader>,
      align: 'end',
      width: '100px',
      render: (val, row) => {
        if (editingLineItemId === row.id) {
          const tooBig = liveCalc.discount > liveCalc.gross
          return (
            <div className="d-flex flex-column align-items-end gap-1">
              <Form.Control
                type="number"
                step="0.001"
                min="0.000"
                size="sm"
                value={lineDiscount}
                onChange={(e) => setLineDiscount(e.target.value)}
                disabled={submitting}
                placeholder="Discount"
                isInvalid={tooBig}
                className="text-end"
                style={{ width: '96px' }}
              />
              {tooBig && <span className="text-danger" style={{ fontSize: '0.65rem' }}>Exceeds gross</span>}
            </div>
          )
        }
        const disc = round3(row.discount_amount)
        return (
          <span className={`font-monospace ${disc ? 'text-danger' : 'text-muted'}`}>
            {disc ? '− ' : ''}{formatAmount(disc)}
          </span>
        )
      }
    },
    {
      key: 'line_total',
      label: <SignedHeader sign="=">Line Total</SignedHeader>,
      align: 'end',
      width: '130px',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        return (
          <LineTotalWithReceipt
            calc={isEditing ? liveCalc : storedCalc(row)}
            qty={isEditing ? lineQty : row.ordered_quantity}
            unitPrice={isEditing ? lineUnitPrice : row.unit_price}
            unitSymbol={row.unit_symbol}
            currency={currency}
            preview={isEditing}
          />
        )
      }
    },
    {
      key: 'stock_unit_cost',
      label: <SignedHeader hint={STOCK_COST_HINT}>Stock Unit Cost</SignedHeader>,
      align: 'end',
      width: '130px',
      render: (val, row) => {
        // Saved figures only: a line being edited is re-allocated by the server on save.
        if (editingLineItemId === row.id) return <span className="text-muted fs-12">after save</span>
        return (
          <StockUnitCost
            allocation={record?.cost_allocation?.[String(row.id)]}
            qty={row.ordered_quantity}
            unitSymbol={row.unit_symbol}
            currency={currency}
          />
        )
      }
    },
    {
      key: 'description',
      label: 'Remarks',
      width: '260px',
      render: (val, row) => {
        if (editingLineItemId === row.id) {
          return (
            <Form.Control
              as="textarea"
              rows={2}
              style={{ resize: 'vertical', minWidth: '200px' }}
              value={lineDesc}
              onChange={(e) => setLineDesc(e.target.value)}
              placeholder="Remarks..."
              disabled={submitting}
            />
          )
        }
        return (
          <div style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap', minWidth: '180px' }}>
            {row.description || '—'}
          </div>
        )
      }
    }
  ], [
    isEmployeeSettled,
    shopBillOptions,
    lineChallanId,
    setLineChallanId,
    editingLineItemId,
    itemOptions,
    itemDropdown,
    lineItemIdVal,
    setLineItemIdVal,
    submitting,
    lineQty,
    setLineQty,
    uomOptions,
    uomDropdown,
    lineUnitIdVal,
    setLineUnitIdVal,
    lineUnitPrice,
    setLineUnitPrice,
    lineVatPercent,
    setLineVatPercent,
    lineAitPercent,
    setLineAitPercent,
    lineDiscount,
    setLineDiscount,
    lineDesc,
    setLineDesc,
    liveCalc,
    currency,
    defaultVat,
    defaultAit,
    creationMode,
  ])

  const actions = useMemo(() => [
    {
      key: 'save',
      label: 'Save Line Item',
      icon: 'solar:diskette-broken',
      variant: 'soft-success',
      visibleWhen: (row) => editingLineItemId === row.id,
      onClick: () => {}, // Handled by form onSubmit
      disabled: submitting,
    },
    {
      key: 'cancel',
      label: 'Cancel',
      icon: 'solar:close-circle-broken',
      variant: 'soft-danger',
      visibleWhen: (row) => editingLineItemId === row.id,
      onClick: () => {
        if (editingLineItemId === 'new') {
          setLineItemIdVal('') // reset or clear
        }
        // This is handled by resetting/cancelling state in parent
      },
      disabled: submitting,
    },
    {
      key: 'edit',
      label: 'Edit Line Item',
      icon: 'solar:pen-2-broken',
      variant: 'soft-warning',
      // The backend only accepts line edits on DRAFT POs; offering the button elsewhere
      // just leads to an error toast.
      visibleWhen: (row) => editingLineItemId !== row.id && lineItemCan.update && linesEditable && row.id !== 'new',
      onClick: (row) => handleStartEditRow(row),
    },
    {
      key: 'delete',
      label: creationMode === 'direct' ? 'Delete Line Item' : 'Deselect Line Item',
      icon: creationMode === 'direct' ? 'solar:trash-bin-minimalistic-broken' : 'solar:close-circle-broken',
      variant: 'soft-danger',
      visibleWhen: (row) => editingLineItemId !== row.id && lineItemCan.delete && linesEditable && row.id !== 'new',
      onClick: (row) => handleStartDeleteLineItem(row),
    },
    {
      key: 'history',
      label: 'View Line Item History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visibleWhen: (row) => editingLineItemId !== row.id && lineItemCan.auditView && row.id !== 'new',
      onClick: (row) => handleViewLineItemHistory(row.id),
    }
  ], [
    editingLineItemId,
    submitting,
    lineItemCan.update,
    lineItemCan.delete,
    lineItemCan.auditView,
    linesEditable,
    creationMode,
    setLineItemIdVal,
    handleStartEditRow,
    handleStartDeleteLineItem,
    handleViewLineItemHistory,
  ])

  // Excluded lines columns definition
  const excludedColumns = useMemo(() => {
    const list = []
    const canSelect = linesEditable && lineItemCan.create

    // Effective values for a row: the in-progress edit if selected, else what the requisition line holds.
    const effective = (row) => {
      const edit = excludedRowEdits[row.id]
      const pick = (field) => (edit?.[field] !== undefined && edit[field] !== '' ? edit[field] : row[field])
      return {
        ordered_quantity: pick('ordered_quantity'),
        unit_price: pick('unit_price'),
        value_added_tax_percentage: pick('value_added_tax_percentage'),
        advance_income_tax_percentage: pick('advance_income_tax_percentage'),
        discount_amount: pick('discount_amount'),
      }
    }

    const editInput = (row, field, { min = '0.000', width = 90, required = false, suffix } = {}) => {
      const input = (
        <Form.Control
          type="number"
          step="0.001"
          min={min}
          size="sm"
          value={excludedRowEdits[row.id]?.[field] ?? ''}
          onChange={(e) => handleExcludedRowEdit(row.id, field, e.target.value)}
          disabled={actionLoading}
          required={required}
          className="text-end"
        />
      )
      if (!suffix) return <div style={{ width }}>{input}</div>
      return (
        <div className="input-group input-group-sm ms-auto" style={{ width }}>
          {input}
          <span className="input-group-text px-1">{suffix}</span>
        </div>
      )
    }

    if (canSelect) {
      list.push({
        key: 'checkbox',
        label: (
          <div className="d-flex justify-content-center align-items-center" style={{ width: '40px' }}>
            <Form.Check
              type="checkbox"
              checked={isAllSelected}
              onChange={handleSelectAllToggle}
              disabled={actionLoading}
            />
          </div>
        ),
        width: '40px',
        align: 'center',
        render: (val, row) => (
          <div className="d-flex justify-content-center align-items-center">
            <Form.Check
              type="checkbox"
              checked={selectedExcludedIds.includes(row.id)}
              onChange={() => handleRowSelectToggle(row)}
              disabled={actionLoading}
            />
          </div>
        )
      })
    }

    list.push(
      {
        key: 'item_name',
        label: 'Item',
        render: (val, row) => <ItemCell name={row.item_name} sku={row.item_sku} />
      },
      {
        key: 'ordered_quantity',
        label: 'Ordered Qty',
        align: 'end',
        render: (val, row) => {
          if (selectedExcludedIds.includes(row.id)) {
            return <div className="d-flex justify-content-end">{editInput(row, 'ordered_quantity', { min: '0.001', required: true })}</div>
          }
          const unitSymbol = row.unit_symbol || ''
          return (
            <span className="text-nowrap">
              {Number(row.ordered_quantity ?? 0).toFixed(3)} {unitSymbol && <span className="text-muted small">({unitSymbol})</span>}
            </span>
          )
        }
      },
      {
        key: 'unit_price',
        label: <SignedHeader sign="×">Unit Price</SignedHeader>,
        align: 'end',
        render: (val, row) => {
          if (selectedExcludedIds.includes(row.id)) {
            return <div className="d-flex justify-content-end">{editInput(row, 'unit_price', { required: true })}</div>
          }
          return <span className="font-monospace">{formatAmount(row.unit_price)}</span>
        }
      },
      {
        key: 'gross_amount',
        label: <SignedHeader sign="=" hint={GROSS_HINT}>Gross Amount</SignedHeader>,
        align: 'end',
        render: (val, row) => (
          <span className="fw-semibold font-monospace">{formatAmount(computeApiLine(effective(row)).gross)}</span>
        )
      },
      {
        key: 'value_added_tax_percentage',
        label: <SignedHeader sign="+" hint={VAT_HINT}>VAT</SignedHeader>,
        align: 'end',
        render: (val, row) => {
          const calc = computeApiLine(effective(row))
          if (selectedExcludedIds.includes(row.id)) {
            return (
              <div className="d-flex flex-column align-items-end gap-1">
                {editInput(row, 'value_added_tax_percentage', { width: 96, suffix: '%' })}
                <LiveAmount sign="+" value={calc.vat} />
              </div>
            )
          }
          return <TaxCell kind="VAT" sign="+" rate={calc.vatPct} amount={calc.vat} defaultRate={defaultVat} />
        }
      },
      {
        key: 'advance_income_tax_percentage',
        label: <SignedHeader sign="−" hint={AIT_HINT}>AIT (withheld)</SignedHeader>,
        align: 'end',
        render: (val, row) => {
          const calc = computeApiLine(effective(row))
          if (selectedExcludedIds.includes(row.id)) {
            return (
              <div className="d-flex flex-column align-items-end gap-1">
                {editInput(row, 'advance_income_tax_percentage', { width: 96, suffix: '%' })}
                <LiveAmount sign="−" value={calc.ait} />
              </div>
            )
          }
          return <TaxCell kind="AIT" sign="−" rate={calc.aitPct} amount={calc.ait} defaultRate={defaultAit} />
        }
      },
      {
        key: 'discount_amount',
        label: <SignedHeader sign="−" hint={DISCOUNT_HINT}>Discount</SignedHeader>,
        align: 'end',
        render: (val, row) => {
          if (selectedExcludedIds.includes(row.id)) {
            return <div className="d-flex justify-content-end">{editInput(row, 'discount_amount')}</div>
          }
          const disc = round3(row.discount_amount)
          return <span className={`font-monospace ${disc ? 'text-danger' : 'text-muted'}`}>{disc ? '− ' : ''}{formatAmount(disc)}</span>
        }
      },
      {
        key: 'line_total',
        label: <SignedHeader sign="=">Line Total</SignedHeader>,
        align: 'end',
        render: (val, row) => {
          const eff = effective(row)
          return (
            <LineTotalWithReceipt
              calc={computeApiLine(eff)}
              qty={eff.ordered_quantity}
              unitPrice={eff.unit_price}
              unitSymbol={row.unit_symbol}
              currency={currency}
              preview={selectedExcludedIds.includes(row.id)}
            />
          )
        }
      },
      {
        key: 'description',
        label: 'Remarks',
        width: '260px',
        render: (val, row) => {
          if (selectedExcludedIds.includes(row.id)) {
            return (
              <Form.Control
                as="textarea"
                rows={2}
                style={{ resize: 'vertical', minWidth: '200px' }}
                value={excludedRowEdits[row.id]?.description ?? ''}
                onChange={(e) => handleExcludedRowEdit(row.id, 'description', e.target.value)}
                disabled={actionLoading}
                placeholder="Remarks..."
              />
            )
          }
          return (
            <div style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap', minWidth: '180px' }}>
              {row.description || '—'}
            </div>
          )
        }
      }
    )

    return list
  }, [
    linesEditable,
    lineItemCan.create,
    isAllSelected,
    handleSelectAllToggle,
    actionLoading,
    selectedExcludedIds,
    handleRowSelectToggle,
    excludedRowEdits,
    handleExcludedRowEdit,
    currency,
    defaultVat,
    defaultAit,
  ])

  return { columns, actions, excludedColumns, liveCalc }
}
