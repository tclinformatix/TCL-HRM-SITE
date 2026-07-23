'use client'

import { useCallback, useEffect, useState } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/ui/StatusBadge'
import { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import { showToast } from '@/utils/toast'
import { binLocationApi } from '../../utils/binLocationApi'

/**
 * BinLocationDetailModal
 * View + inline edit of a single bin location, rendered inside the warehouse
 * detail page (replaces the standalone bin detail route). Reuses the shared
 * DetailsField / DetailsFormField primitives so it matches the details pages.
 */
const BinLocationDetailModal = ({ show, onHide, binId, can = {}, onUpdated, onHistory }) => {
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({ name: '', is_active: true })

  const loadDetails = useCallback(async () => {
    if (!binId) return
    setLoading(true)
    try {
      const data = await binLocationApi.getDetails(binId)
      setDetails(data)
      setFormData({ name: data.name || '', is_active: !!data.is_active })
    } catch (err) {
      showToast(err.message || 'Failed to load bin location details.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [binId])

  useEffect(() => {
    if (show && binId) {
      setIsEditing(false)
      loadDetails()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, binId])

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({ name: details.name || '', is_active: !!details.is_active })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    if (e?.preventDefault) e.preventDefault()
    if (!formData.name.trim()) {
      showToast('Bin location name is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      await binLocationApi.update(binId, {
        name: formData.name.trim(),
        is_active: formData.is_active,
      })
      showToast('Bin Location updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
      onUpdated?.()
    } catch (err) {
      showToast(err.message || 'Failed to update bin location.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleHide = () => {
    setIsEditing(false)
    onHide?.()
  }

  return (
    <Modal show={show} onHide={handleHide} centered size="md">
      <Modal.Header closeButton>
        <Modal.Title>{isEditing ? 'Edit Bin Location' : 'Bin Location Details'}</Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmitEdit}>
        <Modal.Body>
          {loading ? (
            <div className="d-flex align-items-center justify-content-center py-5 gap-2 text-muted">
              <Spinner animation="border" size="sm" />
              <span>Loading...</span>
            </div>
          ) : isEditing ? (
            <Row className="g-3">
              <DetailsFormField
                label="Bin Location Name"
                required
                xl={12}
                lg={12}
                sm={12}
                type="text"
                value={formData.name}
                onChange={(e) => handleFormChange('name', e.target.value)}
              />

              <DetailsFormField label="Warehouse" xl={12} lg={12} sm={12}>
                <Form.Control
                  type="text"
                  value={
                    details?.warehouse_name
                      ? `${details.warehouse_code || ''} - ${details.warehouse_name}`
                      : ''
                  }
                  disabled
                  className="bg-light"
                />
              </DetailsFormField>

              <Col xl={12}>
                <Form.Check
                  type="checkbox"
                  id="bin-active-checkbox-edit"
                  label="Is Active"
                  checked={formData.is_active}
                  onChange={(e) => handleFormChange('is_active', e.target.checked)}
                />
              </Col>
            </Row>
          ) : (
            <Row className="gy-3 gx-3">
              <DetailsField label="Bin Location Code" value={details?.code} xl={6} lg={6} fontMonospace />
              <DetailsField label="Bin Location Name" value={details?.name} xl={6} lg={6} />
              <DetailsField label="Warehouse" xl={6} lg={6}>
                <span className="d-flex flex-column fw-semibold fs-13 text-dark">
                  {details?.warehouse_name || '—'}
                  <span className="font-monospace text-primary">{details?.warehouse_code || '—'}</span>
                </span>
              </DetailsField>
              <DetailsField label="Warehouse Type" value={details?.warehouse_type_display} xl={6} lg={6} />
              <DetailsField label="Status" xl={6} lg={6}>
                <StatusBadge value={details?.is_active} />
              </DetailsField>
            </Row>
          )}
        </Modal.Body>

        <Modal.Footer className="d-flex align-items-center justify-content-between">
          <div>
            {!isEditing && can['audit-view'] && (
              <AppButton
                type="button"
                variant="light"
                icon="solar:history-line-duotone"
                onClick={() => onHistory?.(details)}
                disabled={loading || !details}>
                History
              </AppButton>
            )}
          </div>

          <div className="d-flex align-items-center gap-2">
            {isEditing ? (
              <>
                <AppButton type="button" variant="light" onClick={handleCancelEdit} disabled={submitting}>
                  Cancel
                </AppButton>
                <AppButton
                  type="submit"
                  variant="primary"
                  loading={submitting}
                  disabled={submitting || !formData.name.trim()}>
                  Save Changes
                </AppButton>
              </>
            ) : (
              <>
                <AppButton type="button" variant="light" onClick={handleHide}>
                  Close
                </AppButton>
                {can.update && (
                  <AppButton
                    type="button"
                    variant="primary"
                    icon="solar:pen-2-broken"
                    onClick={() => setIsEditing(true)}
                    disabled={loading || !details}>
                    Edit
                  </AppButton>
                )}
              </>
            )}
          </div>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default BinLocationDetailModal
