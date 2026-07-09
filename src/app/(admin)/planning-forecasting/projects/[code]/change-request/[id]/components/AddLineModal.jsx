'use client'

import { useState, useEffect, useMemo } from 'react'
import { Modal, Form, Button } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { scopeApi } from '../../../../_features/scope/utils/scopeApi'

export default function AddLineModal({
  show,
  onHide,
  crId,
  inclusionOptions,
  lineActionOptions,
  scopeItemsList = [],
  onSuccess,
}) {
  const [action, setAction] = useState('add')
  const [name, setName] = useState('')
  const [inclusion, setInclusion] = useState('in_scope')
  const [target, setTarget] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setAction('add')
      setName('')
      setInclusion('in_scope')
      setTarget('')
    }
  }, [show])

  const targetOptions = useMemo(
    () =>
      scopeItemsList.map((item) => ({
        value: item.id,
        label: `${item.name} (${item.code || 'No Code'})`,
      })),
    [scopeItemsList]
  )

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const body = { action }
      if (action === 'add') {
        body.proposed_payload = { name: name.trim(), inclusion }
      } else {
        body.target_scope_item = target || null
        if (action === 'modify') {
          body.proposed_payload = { name: name.trim()}
        }
      }
      await scopeApi.addCRLine(crId, body)
      showToast('Change line added.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add line.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Add Change Line</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <UniversalSearchableDropdown
              options={lineActionOptions}
              value={action}
              label="Action"
              onChange={(e) => setAction(e.target.value)}
              showIcon={false}
              hidePlaceholderOption
            />
          </div>
          {action !== 'remove' && (
            <div className="mb-3">
              <Form.Label>Item Name</Form.Label>
              <Form.Control
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pedestrian walkway"
              />
            </div>
          )}
          {action === 'add' && (
            <div className="mb-3">
              <UniversalSearchableDropdown
                options={inclusionOptions}
                value={inclusion}
                label="Inclusion"
                onChange={(e) => setInclusion(e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </div>
          )}
          {action !== 'add' && (
            <div className="mb-3">
              <UniversalSearchableDropdown
                options={targetOptions}
                value={target}
                label="Target Scope Item"
                onChange={(e) => setTarget(e.target.value)}
                placeholder="Select existing scope item..."
                showIcon={false}
              />
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <AppButton variant="primary" type="submit" loading={submitting}>
            Add Line
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
