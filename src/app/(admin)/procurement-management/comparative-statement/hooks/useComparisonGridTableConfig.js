import { useMemo, useCallback } from 'react'
import { Badge, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

export const useComparisonGridTableConfig = ({
  record,
  can,
  setActiveAwardLine,
  setAwardLineNotes,
  awardLineModal,
}) => {
  const renderCurrentAward = useCallback((award) => {
    if (!award) return null
    if (typeof award === 'string') return award
    if (typeof award === 'object') {
      return (
        award.awarded_to_supplier_name ||
        award.supplier_name ||
        award.quotation_no ||
        award.supplier_quotation_no ||
        JSON.stringify(award)
      )
    }
    return String(award)
  }, [])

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

  const renderPriceInfo = useCallback((row, quotationId, quotation) => {
    const priceInfo = row.supplier_prices?.[quotation.supplier_id]
    if (!priceInfo) return <span className="text-muted text-center d-block py-2">—</span>

    let unit = '0'
    let total = '0'

    if (typeof priceInfo === 'object') {
      unit = priceInfo.unit_price || priceInfo.rate || priceInfo.price || '0'
      total = priceInfo.line_total || priceInfo.total_price || priceInfo.total || '0'
    } else {
      unit = priceInfo
      total = String(Number(priceInfo) * Number(row.quantity || 0))
    }

    const formattedUnit = Number(unit).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 3,
    })
    const formattedTotal = Number(total).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 3,
    })

    const cheapestSupplierId = getCheapestSupplierId(row)
    const isCheapest = cheapestSupplierId === quotation.supplier_id

    return (
      <div 
        className={`p-2 rounded-2 d-flex flex-column align-items-stretch gap-1 border ${
          isCheapest ? 'border-success' : 'border-transparent'
        }`}
        style={isCheapest ? { backgroundColor: 'rgba(25, 135, 84, 0.08)' } : {}}
      >
        <div className="d-flex align-items-center justify-content-between gap-1">
          <span className={`fs-13 fw-semibold ${isCheapest ? 'text-success' : 'text-dark'}`}>
            Unit: {formattedUnit}
          </span>
          {isCheapest && (
            <Badge bg="success" className="text-white fs-10 px-1 py-0.5 fw-medium">
              Lowest
            </Badge>
          )}
        </div>
        <small className="text-muted fs-11">Total: {formattedTotal}</small>
      </div>
    )
  }, [getCheapestSupplierId])

  const columns = useMemo(() => {
    if (!record?.compared_quotations_info) return []

    // Core columns
    const cols = [
      {
        key: 'line_no',
        label: 'L.No',
        width: '70px',
        align: 'center',
        render: (val, row) => <span className="fw-semibold text-muted">{row.line_no}</span>
      },
      {
        key: 'item_name',
        label: 'Item Name',
        underlineOnHover: true,
        width: '180px',
        render: (val, row) => (
          <span className="fw-medium text-dark text-wrap" style={{ whiteSpace: 'normal' }}>
            {row.item_name}
          </span>
        )
      },
      {
        key: 'quantity',
        label: 'Quantity',
        width: '110px',
        align: 'end',
        render: (val, row) => (
          <span className="fw-semibold text-dark">
            {Number(row.quantity).toLocaleString('en-US', {
              minimumFractionDigits: 0,
              maximumFractionDigits: 3,
            })}
          </span>
        )
      }
    ]

    // Supplier columns
    record.compared_quotations_info.forEach((q) => {
      cols.push({
        key: `supplier_${q.id}`,
        label: (
          <div className="d-flex flex-column align-items-center justify-content-center p-1 text-center">
            <span className="text-dark fw-bold fs-13">{q.supplier_name}</span>
            <small className="text-muted font-monospace fs-10 mt-0.5">{q.quotation_no}</small>
            <span className="badge bg-secondary-subtle text-secondary fs-9 py-0.5 px-2 mt-1.5 border border-secondary-subtle">
              Total: {Number(q.grand_total).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        ),
        minWidth: '220px',
        render: (val, row) => renderPriceInfo(row, q.id, q)
      })
    })

    // Award / Award To column
    cols.push({
      key: 'award_supplier',
      label: 'Award To',
      minWidth: '180px',
      align: 'center',
      render: (val, row) => {
        const isDraft = record?.comparison_status === 'DRAFT'
        if (isDraft && can.update) {
          const dropdownOptions = record.compared_quotations_info
            ?.filter((q) => row.supplier_prices?.[q.supplier_id])
            ?.map((q) => ({
              value: String(q.supplier_id),
              label: q.supplier_name,
            })) || []

          return (
            <UniversalSearchableDropdown
              options={dropdownOptions}
              value={row.current_award ? String(row.current_award.awarded_to_supplier_id || row.current_award.supplier_id || '') : ''}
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
                  // Find the quotation & line ID for this supplier
                  const q = record.compared_quotations_info.find(qi => String(qi.supplier_id) === String(selectedSupplierId))
                  const priceInfo = row.supplier_prices?.[selectedSupplierId]
                  const quoteLineId = priceInfo?.quotation_line_id || priceInfo?.supplier_quotation_line_id || priceInfo?.id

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
          <Badge bg="success-subtle" className="text-success border border-success-subtle py-1.5 px-2.5 fs-11 text-wrap fw-semibold">
            <IconifyIcon icon="solar:cup-first-bold" className="me-1 align-middle fs-13" />
            <span className="align-middle">
              {renderCurrentAward(row.current_award)}
            </span>
          </Badge>
        ) : (
          <Badge bg="light" className="text-secondary border border-light-subtle py-1.5 px-2.5 fs-11 fw-semibold">
            <IconifyIcon icon="solar:info-circle-broken" className="me-1 align-middle fs-13" />
            Unawarded
          </Badge>
        )
      }
    })

    return cols
  }, [record, can.update, renderPriceInfo, renderCurrentAward, setActiveAwardLine, setAwardLineNotes, awardLineModal])

  return { columns }
}
