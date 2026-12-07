import { Modal, Spinner, Badge, Row, Col, Table } from 'react-bootstrap'
import { useQuery } from '@tanstack/react-query'
import { AppButton, IconifyIcon, StatusBadge } from '@/core'
import { formatAmount } from '@/utils/numberFormatter'
import { unwrapUtilsList as toArray } from '../../_shared/accountingApiUtils'
import { eftApi, EFT_STATUS_COLORS } from '../utils/eftApi'

const EFT_STATUS_DISPLAY = {
  GENERATED: 'Generated',
  TRANSMITTED: 'Transmitted',
  ACKED: 'Acknowledged',
  SETTLED: 'Settled',
  REJECTED: 'Rejected',
}

const EFTDetailModal = ({ eftId, onHide }) => {
  const { data: eft = null, isFetching: loading } = useQuery({
    queryKey: ['eft-detail', eftId],
    enabled: Boolean(eftId),
    staleTime: 15_000,
    queryFn: () => eftApi.getById(eftId),
  })

  return (
    <Modal show={!!eftId} onHide={onHide} size="lg" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title><IconifyIcon icon="solar:server-broken" className="me-2" />EFT {eft ? (eft.file_ref || '') : ''}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {loading || !eft ? (
          <div className="text-center py-4"><Spinner animation="border" variant="primary" /></div>
        ) : (
          <>
            <div className="d-flex align-items-center gap-2 mb-3">
              <StatusBadge
                value={eft.status}
                variant={EFT_STATUS_COLORS[eft.status] || 'secondary'}
                status_display={EFT_STATUS_DISPLAY[eft.status] || eft.status}
              />
              <span className="badge badge-soft-secondary border border-secondary border-opacity-25 px-2 py-1 rounded fw-medium">
                {eft.channel} · {eft.file_format}
              </span>
              <span className="ms-auto h5 mb-0">{formatAmount(eft.total_amount)}</span>
            </div>
            <Row className="mb-2">
              <Col md={6}><div className="text-muted small">Settlement ref</div><div className="fw-semibold">{eft.settlement_ref || '—'}</div></Col>
              <Col md={6}><div className="text-muted small">Rejection reason</div><div className="fw-semibold">{eft.rejection_reason || '—'}</div></Col>
            </Row>

            <h6 className="mt-2">Items ({eft.item_count})</h6>
            <Table size="sm" className="align-middle"><thead><tr><th>Payment</th><th>Amount</th></tr></thead>
              <tbody>
                {toArray(eft.items).map((it) => (
                  <tr key={it.id}><td>{it.payment_no || it.payment}</td><td>{formatAmount(it.amount)}</td></tr>
                ))}
              </tbody>
            </Table>

            {eft.generated_content && (
              <>
                <h6 className="mt-2">Generated file</h6>
                <pre className="bg-light p-2 rounded small" style={{ maxHeight: 200, overflow: 'auto' }}>{eft.generated_content}</pre>
              </>
            )}
          </>
        )}
      </Modal.Body>
      <Modal.Footer><AppButton variant="secondary" onClick={onHide}>Close</AppButton></Modal.Footer>
    </Modal>
  )
}

export default EFTDetailModal
