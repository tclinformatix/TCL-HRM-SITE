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

const TemplateModal = ({ show, onHide, companyId, record = null, onSuccess = () => {} }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    template_type: templateTypes = {},
    initLoading: utilsLoading,
    fetchProjectCategories,
  } = useModuleUtils(
    templateApi.utils,
    {
      template_type: {
        default: {},
        deps: [
          show,
          'static',
        ],
      },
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

  const typeOptions = useOpt(templateTypes)

  useEffect(() => {
    if (!show) return
    setForm({
      name: record?.name || '',
      template_type: record?.template_type || 'wbs',
      category: record?.category ? String(record.category) : '',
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
        template_type: form.template_type,
        category: form.category || null,
        description: form.description?.trim() || null,
        is_active: !!form.is_active,
      }
      const res = isEdit
        ? await templateApi.update(record.id, body)
        : await templateApi.create({
          company: companyId,
          ...body,
        })
      showToast(`Template ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save template.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="md" backdrop="static" className="animate__animated animate__fadeIn">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:copy-broken" className="fs-22" />
          {isEdit ? 'Edit Template' : 'Create Template'}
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
                placeholder="e.g. PF-SEED Standard Civil WBS"
                autoFocus
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={typeOptions}
                value={form.template_type || 'wbs'}
                label="Template Type"
                onChange={(e) => set('template_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
                disabled={utilsLoading}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                fetchOptions={fetchProjectCategories}
                initialLabel={record?.category_name || (record?.category ? `Category (ID: ${record.category})` : '')}
                value={form.category || ''}
                label="Category"
                onChange={(e) => set('category', e.target.value)}
                placeholder="Select category (optional)"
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
                placeholder="Briefly describe the template's purpose and usage scope..."
              />
            </Col>

            <Col md={12} className="pt-2">
              <Form.Check
                type="switch"
                id="template-active"
                label="Mark this Template as Active"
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
          submitLabel={isEdit ? 'Save Changes' : 'Create Template'}
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default TemplateModal
