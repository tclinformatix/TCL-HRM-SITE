'use client'

import { useState, useEffect, useCallback } from 'react'
import { Modal, Form, Row, Col, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/table/TableView'
import { bankApi } from '../utils/bankApi'
import { toArray } from '../utils/helper'
import { useBranchesTableConfig } from '../hooks/useBranchesTableConfig'

const EMPTY = {
 branch_code: '',
branch_name: '',
bank_routing: '',
address: '',
contact_information: '' 
}


/**
 * Manage branches for a single bank — list + add (the backend exposes no
 * branch update/delete, so this is intentionally list + create only).
 */
const BranchesModal = ({ show, bank, onHide, showAlert }) => {
  const [branches, setBranches] = useState([])
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')

  const { columns } = useBranchesTableConfig()

  const load = useCallback(async () => {
    if (!bank?.id) return
    setLoading(true)
    try {
      setBranches(toArray(await bankApi.branches.fetchByBank(bank.id)))
    } catch (err) {
      showAlert?.(err.message || 'Failed to load branches', 'danger')
    } finally {
      setLoading(false)
    }
  }, [bank, showAlert])

  useEffect(() => {
    if (show) {
      setForm(EMPTY)
      setError('')
      load()
    }
  }, [show, load])

  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))

  const addBranch = async (e) => {
    e.preventDefault()
    setAdding(true)
    setError('')
    try {
      await bankApi.branches.create({
 ...form,
bank: bank.id 
})
      showAlert?.('Branch added', 'success')
      setForm(EMPTY)
      load()
    } catch (err) {
      setError(err.message || 'Failed to add branch')
    } finally {
      setAdding(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title className="d-flex align-items-center gap-2 fs-5">
          <IconifyIcon icon="solar:map-point-broken" /> Branches — {bank?.name}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form onSubmit={addBranch} className="border rounded p-2 mb-3 bg-light-subtle">
          {error && <Alert variant="danger" className="py-2">{error}</Alert>}
          <Row className="g-2 align-items-end">
            <Col md={3}>
              <Form.Label className="mb-1 small">Branch Code</Form.Label>
              <Form.Control size="sm" value={form.branch_code} onChange={(e) => set('branch_code', e.target.value)} />
            </Col>
            <Col md={3}>
              <Form.Label className="mb-1 small">Branch Name <span className="text-danger">*</span></Form.Label>
              <Form.Control size="sm" value={form.branch_name} onChange={(e) => set('branch_name', e.target.value)} required />
            </Col>
            <Col md={3}>
              <Form.Label className="mb-1 small">Routing Number</Form.Label>
              <Form.Control size="sm" value={form.bank_routing} onChange={(e) => set('bank_routing', e.target.value)} maxLength={30} />
            </Col>
            <Col md={3}>
              <Form.Label className="mb-1 small">Contact</Form.Label>
              <Form.Control size="sm" value={form.contact_information} onChange={(e) => set('contact_information', e.target.value)} />
            </Col>
            <Col md={10}>
              <Form.Control size="sm" placeholder="Address (optional)" value={form.address} onChange={(e) => set('address', e.target.value)} />
            </Col>
            <Col md={2}>
              <AppButton type="submit" size="sm" variant="primary" className="w-100" disabled={adding || !form.branch_name}>
                <IconifyIcon icon="solar:add-circle-broken" className="" /> {adding ? '…' : 'Add'}
              </AppButton>
            </Col>
          </Row>
        </Form>

        <TableView data={branches} columns={columns} loading={loading} bordered showSerial emptyText="No branches yet for this bank." />
      </Modal.Body>
      <Modal.Footer>
        <AppButton variant="light" onClick={onHide} className="d-inline-flex align-items-center gap-1">
          <IconifyIcon icon="solar:close-circle-broken" className="fs-16" /> Close
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default BranchesModal
