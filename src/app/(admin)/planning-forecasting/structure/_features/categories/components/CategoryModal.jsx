'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import useModuleUtils from '@/hooks/useModuleUtils'
import { showToast } from '@/utils/toast'
import { categoryApi } from '../../../utils/structureApi'

const CategoryModal = ({ show, onHide, companyId, record = null, onSuccess = () => {} }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    initLoading: utilsLoading,
    fetchProjectCategories,
  } = useModuleUtils(
    categoryApi.utils,
    {
      projectCategories: {
        default: {},
        deps: [
          show,
          companyId,
        ],
        paginated: true,
        responseKey: 'project_categories',
        singularKey: 'project_category',
        searchParam: 'project_category_search',
      },
    },
    {
      skipMount: true,
      companyId,
      useParamsObject: true,
    }
  )

  useEffect(() => {
    if (!show) return
    setForm({
      name: record?.name || '',
      parent_category: record?.parent_category ? String(record.parent_category) : '',
      description: record?.description || '',
      is_active: record?.is_active ?? true,
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: form.name.trim(),
        parent_category: form.parent_category || null,
        description: form.description?.trim() || null,
        is_active: !!form.is_active,
      }
      const res = isEdit
        ? await categoryApi.update(record.id, body)
        : await categoryApi.create({
          company: companyId,
          ...body,
        })
      showToast(`Category ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save category.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="md" backdrop="static" className="animate__animated animate__fadeIn">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:widget-broken" className="fs-22" />
          {isEdit ? 'Edit Category' : 'Create Category'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="py-3">
          <Row className="g-3">
            {isEdit && record?.code && (
              <Col md={12}>
                <Form.Label className="fw-medium text-dark">Category Code</Form.Label>
                <Form.Control value={record.code} disabled readOnly className="font-monospace bg-light" />
              </Col>
            )}

            <Col md={12}>
              <Form.Label className="fw-medium text-dark">
                Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                value={form.name || ''}
                onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. Bridges & Roads"
                autoFocus
              />
            </Col>

            <Col md={12}>
              <UniversalSearchableDropdown
                fetchOptions={fetchProjectCategories}
                initialLabel={record?.parent_name || (record?.parent_category ? `Parent Category (ID: ${record.parent_category})` : '')}
                value={form.parent_category || ''}
                label="Parent Category"
                onChange={(e) => set('parent_category', e.target.value)}
                placeholder="None (top-level category)"
                showIcon={false}
                valueKey="id"
                labelKey="{name} ({code})"
                disabled={utilsLoading}
              />
            </Col>

            <Col md={12}>
              <Form.Label className="fw-medium text-dark">Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.description || ''}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Add contextual details for this category..."
              />
            </Col>

            <Col md={12} className="pt-2">
              <Form.Check
                type="switch"
                id="cat-active"
                label="Mark this Category as Active"
                checked={!!form.is_active}
                onChange={(e) => set('is_active', e.target.checked)}
                className="fw-medium text-dark"
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          cancelVariant="light"
          submitLabel={isEdit ? 'Save Changes' : 'Create Category'}
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default CategoryModal
