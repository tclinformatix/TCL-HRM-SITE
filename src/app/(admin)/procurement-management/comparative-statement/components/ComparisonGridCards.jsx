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
                        className="h-100 p-3 rounded-3 d-flex flex-column justify-content-between transition-all bg-white"
                        style={{
                          position: 'relative',
                          border: '1px solid var(--bs-border-color)',
                          borderLeft: isAwarded
                            ? '4px solid var(--bs-success)'
                            : isCheapest
                              ? '4px solid var(--bs-primary)'
                              : '1px solid var(--bs-border-color)',
                        }}>
                        {/* Status indicators */}
                        <div className="d-flex align-items-start justify-content-between gap-1 mb-2">
                          <div className="d-flex flex-column">
                            <span className="text-dark fw-bold fs-13">{supplier.supplier_name}</span>
                            <small className="text-muted font-monospace fs-10">{supplier.quotation_no}</small>
                          </div>
                          {isCheapest && (
                            <Badge bg="success" className="text-white fs-11 px-2 py-1 fw-bold shadow-sm d-inline-flex align-items-center gap-0.5">
                              <IconifyIcon icon="solar:cup-first-bold" className="fs-13" />
                              Lowest Price
                            </Badge>
                          )}
                        </div>

                        {/* Price Details */}
                        <div className="my-3">
                          {priceInfo ? (
                            <div>
                              <div className="d-flex align-items-baseline gap-1">
                                <span className="text-muted fs-11">Unit:</span>
                                <span className={`fs-18 fw-bold ${isCheapest ? 'text-success' : 'text-dark'}`}>
                                  {Number(priceInfo.unit_price || priceInfo.rate || priceInfo || 0).toLocaleString('en-US', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 3,
                                  })}
                                </span>
                              </div>
                              <div className="text-muted fs-11 mt-1">
                                Total Price:{' '}
                                <span className="fw-semibold text-dark">
                                  {Number(priceInfo.line_total || priceInfo.total || Number(priceInfo) * Number(item.quantity || 0)).toLocaleString(
                                    'en-US',
                                    {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    },
                                  )}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted fs-12 italic d-block py-2">— No Quotation Details —</span>
                          )}
                        </div>

                        {/* Award Action */}
                        <div className="mt-2 pt-2 border-top border-light-subtle d-flex justify-content-end">
                          {record.comparison_status === 'DRAFT' && can.update ? (
                            isAwarded ? (
                              <div className="d-flex gap-1 align-items-center w-100">
                                <Button
                                  variant="success"
                                  size="sm"
                                  className="w-100 fs-12 fw-semibold d-inline-flex align-items-center justify-content-center gap-1"
                                  disabled={true}>
                                  <IconifyIcon icon="solar:cup-first-bold" className="fs-15" />
                                  Awarded
                                </Button>
                                <Button
                                  variant="outline-danger"
                                  size="sm"
                                  title="Clear Award"
                                  className="px-2 d-inline-flex align-items-center justify-content-center"
                                  onClick={() => handleAwardClick(item, supplier.supplier_id, true)}>
                                  <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-15" />
                                </Button>
                              </div>
                            ) : (
                              <Button
                                variant="outline-primary"
                                size="sm"
                                className="w-100 fs-12 fw-semibold d-inline-flex align-items-center justify-content-center gap-1"
                                disabled={!priceInfo}
                                onClick={() => handleAwardClick(item, supplier.supplier_id, false)}>
                                <IconifyIcon icon="solar:cup-first-broken" className="fs-15" />
                                Award Item
                              </Button>
                            )
                          ) : (
                            isAwarded && (
                              <Badge
                                bg="success-subtle"
                                className="text-success border border-success-subtle w-100 py-1.5 px-2.5 fs-11 text-center fw-semibold">
                                <IconifyIcon icon="solar:cup-first-bold" className="me-1 align-middle fs-13" />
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
