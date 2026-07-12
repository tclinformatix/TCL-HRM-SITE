import { useState, useEffect, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import { chequeApi } from '../utils/chequeApi'
import { fmt } from '../utils/helper'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'

const DepositChoiceModal = ({ show, cheque, companyId, onHide }) => {
  const patchUrl = useUrlFilter()
  const [choice, setChoice] = useState('existing') // 'existing' | 'new'
  const [slips, setSlips] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedSlipId, setSelectedSlipId] = useState('')
  const [hoveredCard, setHoveredCard] = useState(null)

  useEffect(() => {
    if (show) {
      setChoice('existing')
      setSelectedSlipId('')
      setHoveredCard(null)
    }
  }, [show])

  // Fetch existing slips when modal opens and existing is selected
  useEffect(() => {
    if (show && companyId && choice === 'existing') {
      ;(async () => {
        try {
          setLoading(true)
          const res = await chequeApi.lookups.chequeUtils({ company_id: companyId })
          setSlips(res?.deposit_slips || [])
        } catch (err) {
          showToast(err.message || 'Failed to load deposit slips', 'danger')
        } finally {
          setLoading(false)
        }
      })()
    }
  }, [show, companyId, choice])

  const slipOptions = useMemo(() => {
    return slips.map((s) => ({
      value: String(s.id),
      label: `${s.slip_number} (${s.deposit_date})`,
    }))
  }, [slips])

  if (!cheque) return null

  const handleConfirm = () => {
    if (choice === 'new') {
      const updates = {
 tab: 'slips',
openDeposit: 'true',
direction: '',
status: '' 
}
      if (cheque.bank_account) {
        updates.bank = String(cheque.bank_account)
      }
      patchUrl(updates)
      onHide()
    } else {
      if (!selectedSlipId) return
      const updates = {
        tab: 'slips',
        openDepositSlipId: selectedSlipId,
        autoSelectChequeId: String(cheque.id),
        direction: '',
        status: '',
      }
      if (cheque.bank_account) {
        updates.bank = String(cheque.bank_account)
      }
      patchUrl(updates)
      onHide()
    }
  }

  const isConfirmDisabled = choice === 'existing' && (!selectedSlipId || loading)

  return (
    <Modal show={show} onHide={onHide} centered size="md">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="d-flex align-items-center gap-2">
          <div className="bg-info-subtle text-info p-2 rounded-circle d-flex align-items-center justify-content-center" style={{
 width: 38,
height: 38 
}}>
            <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-4" />
          </div>
          <div>
            <div className="fs-5 fw-semibold">Deposit Cheque</div>
            <div className="text-muted fs-12 fw-normal">Cheque No: {cheque.cheque_number} • Amount: {fmt(cheque.amount)}</div>
          </div>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="pt-3">
        <Row className="g-3 mb-3">
          <Col xs={6}>
            <div
              className={`p-3 border rounded-3 text-center h-100 transition-all d-flex flex-column align-items-center justify-content-center`}
              onClick={() => setChoice('existing')}
              onMouseEnter={() => setHoveredCard('existing')}
              onMouseLeave={() => setHoveredCard(null)}
              style={{
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                borderWidth: '2px',
                borderColor: choice === 'existing' ? 'var(--bs-primary)' : hoveredCard === 'existing' ? 'var(--bs-primary-border-subtle)' : 'var(--bs-border-color-translucent)',
                backgroundColor: choice === 'existing' ? 'var(--bs-primary-bg-subtle)' : 'var(--bs-tertiary-bg)',
                transform: hoveredCard === 'existing' ? 'translateY(-2px)' : 'translateY(0)',
                boxShadow: choice === 'existing' || hoveredCard === 'existing' ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
              }}
            >
              <div className="bg-white text-primary rounded-circle p-2 mb-2 d-flex align-items-center justify-content-center shadow-sm" style={{
 width: 44,
height: 44 
}}>
                <IconifyIcon icon="solar:bill-check-broken" className="fs-3" />
              </div>
              <div className="fw-semibold text-dark fs-14 mb-1">Existing Deposit Slip</div>
              <div className="text-muted fs-11 px-1 line-clamp-2">Add to an existing slip</div>
            </div>
          </Col>
          <Col xs={6}>
            <div
              className={`p-3 border rounded-3 text-center h-100 transition-all d-flex flex-column align-items-center justify-content-center`}
              onClick={() => setChoice('new')}
              onMouseEnter={() => setHoveredCard('new')}
              onMouseLeave={() => setHoveredCard(null)}
              style={{
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                borderWidth: '2px',
                borderColor: choice === 'new' ? 'var(--bs-primary)' : hoveredCard === 'new' ? 'var(--bs-primary-border-subtle)' : 'var(--bs-border-color-translucent)',
                backgroundColor: choice === 'new' ? 'var(--bs-primary-bg-subtle)' : 'var(--bs-tertiary-bg)',
                transform: hoveredCard === 'new' ? 'translateY(-2px)' : 'translateY(0)',
                boxShadow: choice === 'new' || hoveredCard === 'new' ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
              }}
            >
              <div className="bg-white text-primary rounded-circle p-2 mb-2 d-flex align-items-center justify-content-center shadow-sm" style={{
 width: 44,
height: 44 
}}>
                <IconifyIcon icon="solar:add-circle-broken" className="fs-3" />
              </div>
              <div className="fw-semibold text-dark fs-14 mb-1">New Deposit Slip</div>
              <div className="text-muted fs-11 px-1 line-clamp-2">Create a new slip</div>
            </div>
          </Col>
        </Row>

        {choice === 'existing' && (
          <div className="mt-3 p-3 bg-light rounded-3 border">
            {loading ? (
              <div className="d-flex align-items-center justify-content-center py-3 gap-2">
                <Spinner animation="border" size="sm" variant="primary" />
                <span className="text-muted fs-13">Loading existing slips...</span>
              </div>
            ) : slips.length === 0 ? (
              <div className="d-flex align-items-center gap-2 text-warning fs-13 py-1">
                <IconifyIcon icon="solar:danger-triangle-broken" className="fs-4" />
                <span>No existing deposit slips found. Please select &apos;New Deposit Slip&apos; option instead.</span>
              </div>
            ) : (
              <Form.Group>
                <UniversalSearchableDropdown
                  label="Select Deposit Slip"
                  required
                  options={slipOptions}
                  value={selectedSlipId}
                  onChange={(e) => setSelectedSlipId(e.target.value)}
                  placeholder="Choose an existing deposit slip..."
                  showIcon={false}
                />
              </Form.Group>
            )}
          </div>
        )}
      </Modal.Body>
      <Modal.Footer className="border-0 pt-0">
        <AppButton variant="outline-secondary" onClick={onHide}>
          Cancel
        </AppButton>
        <AppButton variant="primary" onClick={handleConfirm} disabled={isConfirmDisabled}>
          Proceed
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default DepositChoiceModal
