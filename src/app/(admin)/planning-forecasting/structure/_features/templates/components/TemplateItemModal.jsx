'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { templateApi } from '../../../utils/structureApi'

const TemplateItemModal = ({ show, onHide, companyId, templateId, itemOptions = [], onSuccess = () => {} }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    item_type: itemTypes = {},
    initLoading: utilsLoading,
  } = useModuleUtils(
    templateApi.utils,
    {
      item_type: {
        default: {},
        deps: [
          show,
          'static',
        ],
      },
    },
    {
      skipMount: true,
      companyId,
      useParamsObject: true,
    }
  )

  const typeOptions = useOpt(itemTypes)

  useEffect(() => {
    if (!show) return
    setForm({
      name: '',
      item_type: 'activity',
      parent_item: '',
      wbs_code: '',
      default_duration_days: 1,
      default_offset_days: 0,
      sort_order: 0,
      default_role: '',
    })
  }, [show])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Item name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: form.name.trim(),
        item_type: form.item_type,
        parent_item: form.parent_item || null,
        wbs_code: form.wbs_code?.trim() || null,
        default_duration_days: form.default_duration_days === '' ? null : Number(form.default_duration_days),
        default_offset_days: form.default_offset_days === '' ? null : Number(form.default_offset_days),
        sort_order: form.sort_order === '' ? 0 : Number(form.sort_order),
        default_role: form.default_role?.trim() || null,
      }
      await templateApi.addItem(templateId, body)
      showToast('Template Item added successfully.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="md" backdrop="static" className="animate__animated animate__fadeIn">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:add-square-broken" className="fs-22" />
          Add Template Item
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="py-3">
          <Row className="g-3">
            <Col md={12}>
              <Form.Label className="fw-medium text-dark">
                Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                value={form.name || ''}
                onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. Excavation and Grading"
                autoFocus
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={typeOptions}
                value={form.item_type || 'activity'}
                label="Item Type"
                onChange={(e) => set('item_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
                disabled={utilsLoading}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={itemOptions}
                value={form.parent_item || ''}
                label="Parent Item"
                onChange={(e) => set('parent_item', e.target.value)}
                placeholder="None (top-level)"
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <Form.Label className="fw-medium text-dark">Duration (days)</Form.Label>
              <Form.Control
                type="number"
                value={form.default_duration_days ?? ''}
                onChange={(e) => set('default_duration_days', e.target.value)}
              />
            </Col>

            <Col md={4}>
              <Form.Label className="fw-medium text-dark">Offset (days)</Form.Label>
              <Form.Control
                type="number"
                value={form.default_offset_days ?? ''}
                onChange={(e) => set('default_offset_days', e.target.value)}
              />
            </Col>

            <Col md={4}>
              <Form.Label className="fw-medium text-dark">Sort Order</Form.Label>
              <Form.Control
                type="number"
                value={form.sort_order ?? ''}
                onChange={(e) => set('sort_order', e.target.value)}
              />
            </Col>

            <Col md={6}>
              <Form.Label className="fw-medium text-dark">WBS Code</Form.Label>
              <Form.Control
                value={form.wbs_code || ''}
                onChange={(e) => set('wbs_code', e.target.value)}
                placeholder="e.g. 1.1"
              />
            </Col>

            <Col md={6}>
              <Form.Label className="fw-medium text-dark">Default Role</Form.Label>
              <Form.Control
                value={form.default_role || ''}
                onChange={(e) => set('default_role', e.target.value)}
                placeholder="e.g. Project Manager"
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          cancelVariant="light"
          submitLabel="Add Item"
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default TemplateItemModal
