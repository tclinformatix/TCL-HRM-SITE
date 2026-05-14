import React from 'react'
import { Modal, Table, Badge, Spinner } from 'react-bootstrap'
import formatDate from '@/utils/formatDate'

const MessFoodingDisbursementSummaryModal = ({ show, onHide, data = [], loading = false }) => {
  const totalAmount = data.reduce((sum, item) => sum + Number(item.amount || 0), 0)

  return (
    <Modal show={show} onHide={onHide} size="lg" centered scrollable>
      <Modal.Header closeButton className="bg-light">
        <Modal.Title className="fs-16 fw-bold">Disbursement Summary</Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-0">
        {loading ? (
          <div className="d-flex justify-content-center align-items-center p-5">
            <Spinner animation="border" variant="primary" />
            <span className="ms-2">Loading summary...</span>
          </div>
        ) : (
          <div className="table-responsive">
            <Table hover className="align-middle mb-0">
              <thead className="bg-light text-muted">
                <tr>
                  <th className="ps-3 fs-13">Location</th>
                  <th className="fs-13">Date</th>
                  <th className="fs-13">Status</th>
                  <th className="pe-3 fs-13 text-end">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.length > 0 ? (
                  data.map((item, idx) => (
                    <tr key={item.pk || idx}>
                      <td className="ps-3 fw-medium text-dark fs-13">{item.mess_fooding_location}</td>
                      <td className="fs-13 text-muted">{formatDate(item.date)}</td>
                      <td>
                        <Badge 
                          bg={item.header_status === 'Collected' ? 'soft-success' : 'soft-warning'} 
                          className={`text-${item.header_status === 'Collected' ? 'success' : 'warning'} border border-${item.header_status === 'Collected' ? 'success' : 'warning'} border-opacity-10`}
                        >
                          {item.header_status}
                        </Badge>
                      </td>
                      <td className="pe-3 text-end fw-bold text-dark fs-13">
                        ৳ {Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="text-center py-4 text-muted">No disbursement data found.</td>
                  </tr>
                )}
              </tbody>
              {data.length > 0 && (
                <tfoot className="bg-light fw-bold border-top">
                  <tr>
                    <td colSpan={3} className="ps-3 text-dark fs-13">Total Disbursed</td>
                    <td className="pe-3 text-end text-danger fs-14">
                      ৳ {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              )}
            </Table>
          </div>
        )}
      </Modal.Body>
    </Modal>
  )
}

export default MessFoodingDisbursementSummaryModal
