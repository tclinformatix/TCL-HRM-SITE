'use client'

import { Fragment, useCallback, useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

export default function ComparisonGridTable({
  record,
  can,
  setActiveAwardLine,
  setAwardLineNotes,
  awardLineModal,
}) {
  const getCheapestSupplierId = useCallback((row) => {
    let cheapestSupplierId = null
    let minPrice = Infinity
    if (!row.supplier_prices) return null
    Object.entries(row.supplier_prices).forEach(([supplierId, priceInfo]) => {
      let price = 0
      if (typeof priceInfo === 'object') {
        price = Number(priceInfo.unit_price || priceInfo.rate || priceInfo.price || 0)
      } else {
        price = Number(priceInfo)
      }
      if (price > 0 && price < minPrice) {
        minPrice = price
        cheapestSupplierId = supplierId
      }
    })
    return cheapestSupplierId
  }, [])

  const getSupplierPriceDetails = useCallback((row, supplierId) => {
    const priceInfo = row.supplier_prices?.[supplierId]
    if (!priceInfo) return null

    let unit = 0
    let total = 0
    let vatPct = 0
    let aitPct = 0
    let disc = 0

    if (typeof priceInfo === 'object') {
      unit = Number(priceInfo.unit_price || priceInfo.rate || priceInfo.price || 0)
      vatPct = Number(priceInfo.vat_pct || priceInfo.vat_percentage || 0)
      aitPct = Number(priceInfo.ait_pct || priceInfo.ait_percentage || 0)
      disc = Number(priceInfo.discount || priceInfo.discount_amount || 0)
      total = Number(priceInfo.line_total || priceInfo.total_price || priceInfo.total || 0)
    } else {
      unit = Number(priceInfo)
      total = unit * Number(row.quantity || 0)
    }

    const qty = Number(row.quantity || 0)
    const subtotal = unit * qty

    // Calculate VAT/AIT amount
    const vatAmount = priceInfo.vat_amount !== undefined ? Number(priceInfo.vat_amount) : (subtotal * vatPct) / 100
    const aitAmount = priceInfo.ait_amount !== undefined ? Number(priceInfo.ait_amount) : (subtotal * aitPct) / 100

    return {
      unit,
      qty,
      subtotal,
      vatPct,
      vatAmount,
      aitPct,
      aitAmount,
      disc,
      total,
    }
  }, [])

  const renderCurrentAward = useCallback((award) => {
    if (!award) return null
    if (typeof award === 'string') return award
    if (typeof award === 'object') {
      return award.awarded_to_supplier_name || award.supplier_name || award.quotation_no || award.supplier_quotation_no || JSON.stringify(award)
    }
    return String(award)
  }, [])

  const suppliers = record.compared_quotations_info || []
  const gridItems = record.comparison_grid || []

  // Compute supplier totals
  const supplierTotals = useMemo(() => {
    return suppliers.map((q) => {
      let subtotalSum = 0
      let vatSum = 0
      let aitSum = 0
      let discountSum = 0
      let totalSum = 0

      gridItems.forEach((row) => {
        const details = getSupplierPriceDetails(row, q.supplier_id)
        if (details) {
          subtotalSum += details.subtotal
          vatSum += details.vatAmount
          aitSum += details.aitAmount
          discountSum += details.disc
          totalSum += details.total
        }
      })

      return {
        supplierId: q.supplier_id,
        subtotalSum,
        vatSum,
        aitSum,
        discountSum,
        totalSum,
      }
    })
  }, [suppliers, gridItems, getSupplierPriceDetails])

  const thStyle = {
    whiteSpace: 'nowrap',
    fontWeight: 600,
    fontSize: '0.78rem',
    letterSpacing: '0.05em',
    color: '#8a929d',
    backgroundColor: 'var(--bs-light-bg-subtle)',
    paddingTop: '0.75rem',
    paddingBottom: '0.75rem',
  }

  if (gridItems.length === 0) {
    return (
      <div className="text-center py-5 border rounded-3 bg-light">
        <IconifyIcon icon="solar:inbox-broken" className="text-muted d-block mx-auto mb-1" style={{ fontSize: 38 }} />
        <span className="text-muted d-block">No comparison items found.</span>
      </div>
    )
  }

  return (
    <div className="table-responsive">
      <table className="table align-middle text-nowrap table-hover mb-0 table-bordered">
        <thead className="bg-light-subtle">
          <tr>
            <th rowSpan={2} style={thStyle} className="text-center align-middle">
              L.No
            </th>
            <th rowSpan={2} style={thStyle} className="align-middle">
              Item Name
            </th>
            <th rowSpan={2} style={thStyle} className="text-end align-middle">
              Quantity
            </th>
            {suppliers.map((q) => (
              <th
                colSpan={6}
                key={q.id}
                style={{ ...thStyle, borderBottom: '1px solid var(--bs-border-color)' }}
                className="text-center">
                <div className="d-flex flex-column align-items-center justify-content-center p-1">
                  <span
                    className="text-primary fw-bold fs-12 text-uppercase text-truncate"
                    style={{ maxWidth: '180px', letterSpacing: '0.03em' }}
                    title={q.supplier_name}>
                    {q.supplier_name}
                  </span>
                </div>
              </th>
            ))}
            <th rowSpan={2} style={thStyle} className="text-center align-middle">
              Award To
            </th>
          </tr>
          <tr>
            {suppliers.map((q) => (
              <Fragment key={`sub_hdr_${q.id}`}>
                <th style={{ ...thStyle, fontSize: '0.72rem', minWidth: '95px' }} className="text-end">
                  Rate
                </th>
                <th style={{ ...thStyle, fontSize: '0.72rem' }} className="text-end">
                  VAT (%)
                </th>
                <th style={{ ...thStyle, fontSize: '0.72rem' }} className="text-end">
                  AIT (%)
                </th>
                <th style={{ ...thStyle, fontSize: '0.72rem' }} className="text-end">
                  Discount
                </th>
                <th style={{ ...thStyle, fontSize: '0.72rem' }} className="text-end">
                  Total
                </th>
                <th style={{ ...thStyle, fontSize: '0.72rem', minWidth: '85px' }} className="text-center">
                  Status
                </th>
              </Fragment>
            ))}
          </tr>
        </thead>
        <tbody>
          {gridItems.map((row, idx) => {
            const cheapestSupplierId = getCheapestSupplierId(row)

            return (
              <tr key={row.id ?? idx} style={{ verticalAlign: 'middle' }}>
                <td className="text-muted text-center fw-semibold font-monospace" style={{ width: 50 }}>
                  {row.line_no}
                </td>
                <td className="fw-semibold text-dark text-wrap fs-13" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
                  {row.item_name}
                </td>
                <td className="fw-bold text-dark font-monospace text-end" style={{ width: 90 }}>
                  {Number(row.quantity).toLocaleString('en-US', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 3,
                  })}
                </td>
                {suppliers.map((q) => {
                  const details = getSupplierPriceDetails(row, q.supplier_id)
                  const isCheapest = cheapestSupplierId === q.supplier_id
                  const isAwarded =
                    row.current_award &&
                    String(row.current_award.awarded_to_supplier_id || row.current_award.supplier_id || '') ===
                      String(q.supplier_id)

                  let cellBg = {}
                  let textClass = 'text-dark'
                  if (isAwarded) {
                    cellBg = { backgroundColor: 'rgba(59, 130, 246, 0.05)' }
                    textClass = 'text-primary fw-semibold'
                  } else if (isCheapest) {
                    cellBg = { backgroundColor: 'rgba(25, 135, 84, 0.04)' }
                    textClass = 'text-success fw-semibold'
                  }

                  if (!details) {
                    return (
                      <td key={q.id} colSpan={6} className="text-muted text-center py-2" style={{ ...cellBg, fontStyle: 'italic' }}>
                        —
                      </td>
                    )
                  }

                  return (
                    <Fragment key={`vals_${q.id}`}>
                      <td style={cellBg} className="text-end">
                        <span className={textClass}>
                          {details.unit.toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </td>
                      <td style={cellBg} className="text-end text-muted font-monospace fs-12">
                        {details.vatPct > 0 ? `${details.vatPct.toFixed(2)}%` : '—'}
                      </td>
                      <td style={cellBg} className="text-end text-muted font-monospace fs-12">
                        {details.aitPct > 0 ? `${details.aitPct.toFixed(2)}%` : '—'}
                      </td>
                      <td style={cellBg} className="text-end text-muted font-monospace fs-12">
                        {details.disc > 0
                          ? details.disc.toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : '—'}
                      </td>
                      <td style={cellBg} className={`text-end font-monospace ${textClass}`}>
                        {details.total.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td style={cellBg} className="text-center">
                        {isAwarded ? (
                          <Badge bg="primary" className="text-white fs-9 px-1.5 py-0.5 fw-semibold d-inline-flex align-items-center gap-0.5">
                            <IconifyIcon icon="solar:cup-first-bold" className="fs-10" />
                            Awarded
                          </Badge>
                        ) : isCheapest ? (
                          <Badge bg="success" className="text-white fs-9 px-1.5 py-0.5 fw-semibold d-inline-flex align-items-center">
                            Lowest
                          </Badge>
                        ) : (
                          <span className="text-muted font-monospace fs-12">—</span>
                        )}
                      </td>
                    </Fragment>
                  )
                })}
                <td className="text-center" style={{ width: 160 }}>
                  {(() => {
                    const isDraft = record?.comparison_status === 'DRAFT'
                    if (isDraft && can.update) {
                      const dropdownOptions =
                        suppliers
                          ?.filter((q) => row.supplier_prices?.[q.supplier_id])
                          ?.map((q) => ({
                            value: String(q.supplier_id),
                            label: q.supplier_name,
                          })) || []

                      return (
                        <UniversalSearchableDropdown
                          options={dropdownOptions}
                          value={
                            row.current_award
                              ? String(row.current_award.awarded_to_supplier_id || row.current_award.supplier_id || '')
                              : ''
                          }
                          placeholder="-- Unawarded --"
                          compact={true}
                          showIcon={false}
                          style={{ minWidth: '160px' }}
                          onChange={(e) => {
                            const selectedSupplierId = e.target.value
                            if (!selectedSupplierId) {
                              // Clear award
                              setActiveAwardLine({
                                rfq_line_item_id: row.rfq_line_item_id,
                                supplier_quotation_line_id: null,
                                item_name: row.item_name,
                                supplier_name: 'None',
                                quotation_no: '',
                              })
                              setAwardLineNotes('')
                              awardLineModal.show()
                            } else {
                              const q = suppliers.find((qi) => String(qi.supplier_id) === String(selectedSupplierId))
                              const priceInfo = row.supplier_prices?.[selectedSupplierId]
                              const quoteLineId =
                                priceInfo?.quotation_line_id || priceInfo?.supplier_quotation_line_id || priceInfo?.id

                              setActiveAwardLine({
                                rfq_line_item_id: row.rfq_line_item_id,
                                supplier_quotation_line_id: quoteLineId,
                                item_name: row.item_name,
                                supplier_name: q ? q.supplier_name : '',
                                quotation_no: q ? q.quotation_no : '',
                              })
                              setAwardLineNotes('')
                              awardLineModal.show()
                            }
                          }}
                        />
                      )
                    }

                    return row.current_award ? (
                      <Badge
                        bg="success-subtle"
                        className="text-success border border-success-subtle py-1.5 px-2.5 fs-11 text-wrap fw-semibold">
                        <IconifyIcon icon="solar:cup-first-bold" className="me-1 align-middle fs-13" />
                        <span className="align-middle">{renderCurrentAward(row.current_award)}</span>
                      </Badge>
                    ) : (
                      <Badge bg="light" className="text-secondary border border-light-subtle py-1.5 px-2.5 fs-11 fw-semibold">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-1 align-middle fs-13" />
                        Unawarded
                      </Badge>
                    )
                  })()}
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr
            style={{
              borderTop: '2px solid var(--bs-border-color)',
              borderBottom: '2px solid var(--bs-border-color)',
              backgroundColor: 'var(--bs-light-bg-subtle)',
              verticalAlign: 'middle',
            }}>
            <td colSpan={3} className="text-end fw-bold text-dark pe-3">
              Grand Total
            </td>
            {suppliers.map((q) => {
              const totals = supplierTotals.find((t) => t.supplierId === q.supplier_id)
              const finalTotal = q.grand_total !== undefined ? Number(q.grand_total) : (totals?.totalSum || 0)

              return (
                <Fragment key={`foot_${q.id}`}>
                  <td className="text-end text-muted font-monospace">—</td>
                  <td className="text-end text-muted font-monospace">—</td>
                  <td className="text-end text-muted font-monospace">—</td>
                  <td className="text-end text-dark fw-semibold font-monospace fs-12">
                    {totals && totals.discountSum > 0
                      ? totals.discountSum.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })
                      : '—'}
                  </td>
                  <td className="text-end text-primary fw-bold font-monospace">
                    {finalTotal.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td className="text-center text-muted font-monospace">—</td>
                </Fragment>
              )
            })}
            <td></td>
          </tr>
        </tfoot>
      </table>
    </div>

  )
}
