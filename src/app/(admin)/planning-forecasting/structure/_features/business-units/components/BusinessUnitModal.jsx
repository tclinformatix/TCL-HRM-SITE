'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import useModuleUtils from '@/hooks/useModuleUtils'
import { showToast } from '@/utils/toast'
import { businessUnitApi } from '../../../utils/structureApi'

const BusinessUnitModal = ({ show, onHide, companyId, record = null, onSuccess = () => {} }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    initLoading: utilsLoading,
    fetchEmployees,
  } = useModuleUtils(
    businessUnitApi.utils,
    {
      employees: {
        default: {},
        deps: [
          show,
          companyId,
        ],
        paginated: true,
        singularKey: 'employee',
        searchParam: 'employee_search',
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
      head: record?.head || '',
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
        head: form.head || null,
        is_active: !!form.is_active,
      }
      const res = isEdit
        ? await businessUnitApi.update(record.id, body)
        : await businessUnitApi.create({
          company: companyId,
          ...body,
        })
      showToast(`Business Unit ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save business unit.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="md" backdrop="static" className="animate__animated animate__fadeIn">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:buildings-3-broken" className="fs-22" />
          {isEdit ? 'Edit Business Unit' : 'Create Business Unit'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="py-3">
          <Row className="g-3">
            {isEdit && record?.code && (
              <Col md={12}>
                <Form.Label className="fw-medium text-dark">Business Unit Code</Form.Label>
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
                placeholder="e.g. PF-SEED Civil Engineering BU"
                autoFocus
              />
            </Col>

            <Col md={12}>
              <UniversalSearchableDropdown
                fetchOptions={fetchEmployees}
                initialLabel={record?.head_name || (record?.head ? `Head (ID: ${record.head})` : '')}
                value={form.head || ''}
                label="Business Unit Head"
                onChange={(e) => set('head', e.target.value)}
                placeholder="Select Head of Business Unit (optional)"
                showIcon={false}
                valueKey="employee_id"
                labelKey="{employee_full_name} ({employee_id})"
                disabled={utilsLoading}
              />
            </Col>

            <Col md={12} className="pt-2">
              <Form.Check
                type="switch"
                id="bu-active"
                label="Mark this Business Unit as Active"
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
          submitLabel={isEdit ? 'Save Changes' : 'Create Business Unit'}
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default BusinessUnitModal
