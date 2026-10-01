'use client'

import { useEffect, useState } from 'react'
import { Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import { showToast } from '@/utils/toast'
import { roleApi } from '../../utils/permissionApi'

/**
 * Create / edit a role. One modal for both, following the house pattern of a
 * single form-state object plus a `set(key, value)` helper.
 */
const RoleFormModal = ({ show, onHide, role, onSaved }) => {
  const isEdit = Boolean(role?.id)
  const [form, setForm] = useState({ name: '', description: '', is_active: true })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!show) return
    setForm({
      name: role?.name ?? '',
      description: role?.description ?? '',
      is_active: role?.is_active ?? true,
    })
    setError('')
  }, [show, role])

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError('Role name is required.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      let saved
      if (isEdit) {
        saved = await roleApi.update(role.id, form)
        showToast('Role updated successfully.', 'success')
      } else {
        saved = await roleApi.create(form)
        showToast('Role created. Now choose what it can do.', 'success')
      }
      onSaved?.(saved, { created: !isEdit })
      onHide()
    } catch (err) {
      setError(err.message || 'Failed to save role.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit Role — ${role?.name}` : 'Create Role'}
      onSubmit={handleSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create Role'}
      submitting={submitting}
      size="md">
      {error && <div className="alert alert-danger fs-13 py-2">{error}</div>}

      <Form.Group className="mb-3">
        <Form.Label className="fw-semibold fs-13">
          Role Name <span className="text-danger">*</span>
        </Form.Label>
        <Form.Control
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
          placeholder="e.g. Finance Manager"
          autoFocus
        />
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label className="fw-semibold fs-13">Description</Form.Label>
        <Form.Control
          as="textarea"
          rows={3}
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          placeholder="What is this role for? Who should have it?"
        />
      </Form.Group>

      <Form.Check
        type="switch"
        id="role-is-active"
        label="Active"
        checked={form.is_active}
        onChange={(e) => set('is_active', e.target.checked)}
      />
    </AppModal>
  )
}

export default RoleFormModal
