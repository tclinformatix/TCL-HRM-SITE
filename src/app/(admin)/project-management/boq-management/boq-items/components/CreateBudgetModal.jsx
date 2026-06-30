'use client'

import { useState, useEffect } from 'react'
import { Modal } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export default function CreateBudgetModal({ show, onHide, onSave, submitting }) {
    const [title, setTitle] = useState('')
    const [vat, setVat] = useState('')

    useEffect(() => {
        if (show) {
            setTitle('')
            setVat('')
        }
    }, [show])

    const handleSubmit = (e) => {
        e.preventDefault()
        onSave({
            title: title.trim(),
            vat: vat !== '' ? Number(vat) : 0,
        })
    }

    return (
        <Modal show={show} onHide={onHide} centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:add-circle-broken" className="me-2" />Create Budgeting Header
                </Modal.Title>
            </Modal.Header>
            <form onSubmit={handleSubmit}>
                <Modal.Body>
                    <div className="mb-3">
                        <label className="form-label">Title <span className="text-danger">*</span></label>
                        <input
                            type="text"
                            className="form-control"
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            placeholder="e.g. Phase 1 Budget"
                            required
                            autoFocus
                        />
                    </div>
                    <div className="mb-3">
                        <label className="form-label">VAT (%)</label>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            step="any"
                            className="form-control"
                            value={vat}
                            onChange={e => setVat(e.target.value)}
                            placeholder="e.g. 15"
                        />
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <button type="button" className="btn btn-secondary" onClick={onHide} disabled={submitting}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                        {submitting ? 'Creating…' : 'Create'}
                    </button>
                </Modal.Footer>
            </form>
        </Modal>
    )
}
