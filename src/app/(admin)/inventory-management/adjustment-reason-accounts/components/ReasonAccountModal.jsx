'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { reasonAccountApi } from '../utils/reasonAccountApi'

/**
 * Maps one reason code to a GL account for a company. `row` is always a full reason row —
 * it carries an `id` when a mapping already exists, and null when this reason is still
 * falling back to the item category account.
 */
const ReasonAccountModal = ({ show, onHide, row, companyId, accountOptions = [], accountDropdown = {}, onSaved }) => {
  const [submitting, setSubmitting] = useState(false)
  const [glAccount, setGlAccount] = useState('')
  const [isActive, setIsActive] = useState(true)

  useEffect(() => {
    if (show) {
      setGlAccount(row?.gl_account || '')
      setIsActive(row?.id ? Boolean(row.is_active) : true)
    }
  }, [show, row])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!glAccount) {
      showToast('Select a GL account.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      if (row?.id) {
        await reasonAccountApi.update(row.id, { gl_account_id: glAccount, is_active: isActive })
        showToast(`${row.reason_code_display} mapping updated.`, 'success')
      } else {
        await reasonAccountApi.create({
          company_id: companyId,
          reason_code: row?.reason_code,
          gl_account_id: glAccount,
          is_active: isActive,
        })
        showToast(`${row?.reason_code_display} mapped.`, 'success')
      }
      onHide()
      onSaved?.()
    } catch (err) {
      showToast(err.message || 'Failed to save the mapping.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={() => !submitting && onHide()} backdrop="static" centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton={!submitting}>
          <Modal.Title className="fs-16 fw-semibold">
            {row?.id ? 'Edit' : 'Map'} — {row?.reason_code_display}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-3">
          <Row className="gy-3">
            <Col xs={12}>
              <UniversalSearchableDropdown
                {...accountDropdown}
                options={accountOptions}
                initialLabel={row?.gl_account_code ? `${row.gl_account_code} - ${row.gl_account_name}` : null}
                value={glAccount}
                onChange={(e) => setGlAccount(e.target.value)}
                label="Gain / Loss Account"
                placeholder="Select Account"
                showIcon={false}
                required
              />
              <div className="fs-11 text-muted mt-1">
                Adjustments carrying this reason will post their gain/loss leg here instead
                of the item category adjustment account.
              </div>
            </Col>
            <Col xs={12}>
              <Form.Check
                type="switch"
                id="reason-account-active"
                label="Active"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <div className="fs-11 text-muted mt-1">
                Switch off to fall back to the item category account without deleting the mapping.
              </div>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="py-2">
          <AppButton variant="outline-secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton type="submit" variant="primary" loading={submitting} disabled={submitting}>
            Save
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ReasonAccountModal
