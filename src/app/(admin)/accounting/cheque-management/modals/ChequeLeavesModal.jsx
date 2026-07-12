import { useState, useEffect } from 'react'
import { Modal, Spinner, Badge, Table } from 'react-bootstrap'
import { chequeApi } from '../utils/chequeApi'
import { toArray } from '../utils/helper'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'

const LEAF_COLORS = {
 AVAILABLE: 'success',
USED: 'secondary',
VOID: 'danger' 
}

/** Read-only list of a cheque book's leaves and their status. */
const ChequeLeavesModal = ({ book, onHide }) => {
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!book) { setLeaves([]); return }
    ;(async () => {
      try {
        setLoading(true)
        const res = await chequeApi.books.leaves(book.id)
        setLeaves(toArray(res?.results ?? res?.data ?? res))
      } catch (e) {
        showToast(e.message || 'Failed to fetch leaves', 'danger')
      } finally {
        setLoading(false)
      }
    })()
  }, [book]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal show={!!book} onHide={onHide} centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title>Leaves · {book?.cheque_book_no}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {loading ? (
          <div className="text-center py-4"><Spinner animation="border" variant="primary" /></div>
        ) : leaves.length === 0 ? (
          <p className="text-muted text-center mb-0">No leaves.</p>
        ) : (
          <Table size="sm" className="align-middle mb-0">
            <thead><tr><th>Page</th><th>No.</th><th>Status</th></tr></thead>
            <tbody>
              {leaves.map((l) => (
                <tr key={l.id}>
                  <td>{l.cheque_page_number}</td>
                  <td>{l.numeric_number}</td>
                  <td><Badge bg={LEAF_COLORS[l.status] || 'secondary'}>{l.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Modal.Body>
      <Modal.Footer>
        <AppButton variant="outline-secondary" onClick={onHide}>Close</AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default ChequeLeavesModal
