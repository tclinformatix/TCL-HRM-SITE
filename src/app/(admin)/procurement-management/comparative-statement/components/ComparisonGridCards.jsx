'use client'

import { Card, Row, Col, Badge, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export default function ComparisonGridCards({ record, can, setActiveAwardLine, setAwardLineNotes, awardLineModal }) {
  const getCheapestSupplierId = (row) => {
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
  }

  const isSupplierAwarded = (row, supplierId) => {
    if (!row.current_award) return false
    const awardedId = row.current_award.awarded_to_supplier_id || row.current_award.supplier_id
    return String(awardedId) === String(supplierId)
  }

  const handleAwardClick = (row, supplierId, isClear = false) => {
    if (isClear) {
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
      const q = record.compared_quotations_info.find((qi) => String(qi.supplier_id) === String(supplierId))
      const priceInfo = row.supplier_prices?.[supplierId]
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
  }

  const gridItems = record.comparison_grid || []
  const suppliers = record.compared_quotations_info || []

  if (gridItems.length === 0) {
    return (
      <div className="text-center py-5 border rounded-3 bg-light">
        <IconifyIcon icon="solar:info-circle-broken" className="text-muted fs-40 mb-2" />
        <p className="text-muted mb-0">No comparison items found.</p>
      </div>
    )
  }

  // Calculate dynamic column sizes based on number of suppliers
  const colLg = suppliers.length === 1 ? 12 : suppliers.length === 2 ? 6 : 4

  return (
    <div className="comparison-cards-container">
      <style>{`
        .supplier-quote-card {
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.08);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
        }
        .supplier-quote-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 20px -5px rgba(0, 0, 0, 0.08);
          border-color: rgba(13, 110, 253, 0.3);
        }
        .supplier-quote-card.awarded {
          background: rgba(25, 135, 84, 0.015);
          border-color: rgba(25, 135, 84, 0.2);
        }
        .supplier-quote-card.awarded:hover {
          border-color: var(--bs-success);
          box-shadow: 0 10px 20px -5px rgba(25, 135, 84, 0.12);
        }
        .supplier-quote-card.cheapest {
          background: rgba(25, 135, 84, 0.005);
        }
        .supplier-quote-card.cheapest:hover {
          border-color: var(--bs-success);
          box-shadow: 0 10px 20px -5px rgba(25, 135, 84, 0.12);
        }
        .border-dashed {
          border-top: 1px dashed rgba(0, 0, 0, 0.08);
        }
      `}</style>
      {gridItems.map((item, idx) => {
        const cheapestSupplierId = getCheapestSupplierId(item)

        return (
          <Card key={item.id || idx} className="mb-4 border shadow-sm">
            {/* Card Header: Item info */}
            <Card.Header className="bg-light py-2.5 px-3 border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-secondary-subtle text-secondary fs-11 px-2 py-1 border border-secondary-subtle">L.No {item.line_no}</span>
                <span className="fw-semibold text-dark fs-14">{item.item_name}</span>
              </div>
              <div className="d-flex align-items-center gap-1 fs-13 text-secondary">
                <IconifyIcon icon="solar:box-broken" className="fs-16" />
                <span>Quantity:</span>
                <strong className="text-dark">
                  {Number(item.quantity).toLocaleString('en-US', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 3,
                  })}
                </strong>
              </div>
            </Card.Header>

            {/* Card Body: Quotations comparison */}
            <Card.Body className="p-3">
              <Row className="g-3">
                {suppliers.map((supplier) => {
                  const priceInfo = item.supplier_prices?.[supplier.supplier_id]
                  const isAwarded = isSupplierAwarded(item, supplier.supplier_id)
                  const isCheapest = cheapestSupplierId === supplier.supplier_id

                  return (
                    <Col key={supplier.id} xs={12} md={6} lg={colLg}>
                      <div
                        className={`supplier-quote-card h-100 p-3 rounded-3 d-flex flex-column justify-content-between ${
                          isAwarded ? 'awarded' : isCheapest ? 'cheapest' : ''
                        }`}
                        style={{
                          position: 'relative',
                          borderLeft: isAwarded
                            ? '4px solid var(--bs-success)'
                            : isCheapest
                              ? '4px solid var(--bs-success)'
                              : '4px solid transparent',
                        }}>
                        {/* Status indicators */}
                        <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                          <div className="d-flex flex-column min-w-0">
                            <span className="text-dark fw-bold fs-14 text-truncate" title={supplier.supplier_name}>
                              {supplier.supplier_name}
                            </span>
                            <small className="text-secondary font-monospace fs-11 mt-0.5">{supplier.quotation_no}</small>
                          </div>
                          {isCheapest && (
                            <Badge
                              bg="success"
                              className="text-white fs-10 px-2 py-1 fw-bold shadow-sm d-inline-flex align-items-center gap-0.5 shrink-0">
                              <IconifyIcon icon="solar:cup-first-bold" className="fs-12" />
                              Lowest
                            </Badge>
                          )}
                        </div>

                        {/* Price Details */}
                        <div className="my-3 p-2.5 rounded-2 bg-light-subtle border border-light-subtle d-flex flex-column gap-2">
                          {priceInfo ? (
                            <>
                              <div className="d-flex justify-content-between align-items-center">
                                <span className="text-muted fs-11">Unit Price:</span>
                                <span className={`fs-15 fw-bold ${isCheapest ? 'text-success' : 'text-dark'}`}>
                                  {Number(priceInfo.unit_price || priceInfo.rate || priceInfo || 0).toLocaleString('en-US', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 3,
                                  })}
                                </span>
                              </div>
                              <div className="d-flex justify-content-between align-items-center pt-2 border-top border-dashed">
                                <span className="text-muted fs-11">Total Price:</span>
                                <span className="fs-14 fw-semibold text-dark">
                                  {Number(priceInfo.line_total || priceInfo.total || Number(priceInfo) * Number(item.quantity || 0)).toLocaleString(
                                    'en-US',
                                    {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    },
                                  )}
                                </span>
                              </div>
                            </>
                          ) : (
                            <div className="text-center py-2 text-muted fs-12 italic">— No Quotation Details —</div>
                          )}
                        </div>

                        {/* Award Action */}
                        <div className="mt-auto pt-3 border-top border-light-subtle">
                          {record.comparison_status === 'DRAFT' && can.update ? (
                            isAwarded ? (
                              <div className="d-flex gap-2 align-items-center w-100">
                                <Badge
                                  bg="success-subtle"
                                  className="text-success border border-success-subtle flex-grow-1 py-2 fs-12 fw-bold d-inline-flex align-items-center justify-content-center gap-1">
                                  <IconifyIcon icon="solar:cup-first-bold" className="fs-14" />
                                  Awarded
                                </Badge>
                                <Button
                                  variant="outline-danger"
                                  size="sm"
                                  title="Clear Award"
                                  className="px-2.5 py-1.5 d-inline-flex align-items-center justify-content-center"
                                  onClick={() => handleAwardClick(item, supplier.supplier_id, true)}>
                                  <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-15" />
                                </Button>
                              </div>
                            ) : (
                              <Button
                                variant="outline-primary"
                                size="sm"
                                className="w-100 py-1.5 fs-12 fw-bold d-inline-flex align-items-center justify-content-center gap-1 shadow-sm"
                                disabled={!priceInfo}
                                onClick={() => handleAwardClick(item, supplier.supplier_id, false)}>
                                <IconifyIcon icon="solar:cup-first-broken" className="fs-14" />
                                Award Item
                              </Button>
                            )
                          ) : (
                            isAwarded && (
                              <Badge
                                bg="success-subtle"
                                className="text-success border border-success-subtle w-100 py-2 fs-12 fw-bold d-inline-flex align-items-center justify-content-center gap-1">
                                <IconifyIcon icon="solar:cup-first-bold" className="fs-14" />
                                Awarded
                              </Badge>
                            )
                          )}
                        </div>
                      </div>
                    </Col>
                  )
                })}
              </Row>
            </Card.Body>
          </Card>
        )
      })}
    </div>
  )
}
