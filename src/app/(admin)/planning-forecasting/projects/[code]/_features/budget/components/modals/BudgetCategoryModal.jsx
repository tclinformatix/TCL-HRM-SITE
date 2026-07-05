'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { budgetCategoryApi } from '../../utils/budgetApi'

export default function BudgetCategoryModal({ show, onHide, companyId, record, onSuccess }) {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  // Adapter for useModuleUtils to fetch category utils dynamically when modal is shown
  const fetchUtils = useCallback(async (cId, isShown) => {
    if (!cId || !isShown) return null
    return budgetCategoryApi.utils(cId)
  }, [])

  const {
    cost_nature = {},
    budget_categories = [],
    accounts = [],
    initLoading: utilsLoading,
  } = useModuleUtils(
    fetchUtils,
    {
      cost_nature: { default: {}, deps: [companyId, show] },
      budget_categories: { default: [], deps: [companyId, show] },
      accounts: { default: [], deps: [companyId, show] },
    },
    { companyId, skipMount: true }
  )

  const costNatureOptions = useOpt(cost_nature)

  // Exclude current category from parent options if in edit mode to prevent circular parent relations
  const filteredCategories = useMemo(() => {
    if (!isEdit || !record?.id) return budget_categories
    return budget_categories.filter((c) => String(c.id) !== String(record.id))
  }, [budget_categories, isEdit, record])

  const parentOptions = useOpt(filteredCategories, 'id', (item) =>
    item.code ? `${item.code} - ${item.name}` : item.name
  )

  const accountOptions = useOpt(accounts, 'id', (item) =>
    item.code ? `${item.code} - ${item.name}` : item.name
  )

  useEffect(() => {
    if (show) {
      setForm({
        name: record?.name || '',
        code: record?.code || '',
        cost_nature: record?.cost_nature || 'opex',
        parent: record?.parent ? String(record.parent) : '',
        default_gl_account: record?.default_gl_account ? String(record.default_gl_account) : '',
        is_active: record?.is_active ?? true,
      })
    }
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    
    setSubmitting(true)
    try {
      if (isEdit) {
        await budgetCategoryApi.update(record.id, {
          name: form.name.trim(),
          cost_nature: form.cost_nature,
          parent: form.parent || null,
          default_gl_account: form.default_gl_account || null,
          is_active: form.is_active,
        })
      } else {
        await budgetCategoryApi.create({
          company: companyId,
          name: form.name.trim(),
          code: form.code.trim() || undefined,
          cost_nature: form.cost_nature,
          parent: form.parent || null,
          default_gl_account: form.default_gl_account || null,
          is_active: form.is_active,
        })
      }
      showToast(`Category ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || `Failed to ${isEdit ? 'update' : 'create'} category.`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Budget Category' : 'Create Budget Category'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {utilsLoading && (
            <div className="text-center py-3 text-muted">
              <Spinner size="sm" className="me-2" />
              Loading dropdown options...
            </div>
          )}
          
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Name <span className="text-danger">*</span></Form.Label>
              <Form.Control 
                value={form.name || ''} 
                onChange={(e) => set('name', e.target.value)} 
                autoFocus 
              />
            </Col>
            
            <Col md={4}>
              <Form.Label>Code {!isEdit && <span className="text-danger">*</span>}</Form.Label>
              <Form.Control 
                value={form.code || ''} 
                onChange={(e) => set('code', e.target.value)} 
                placeholder={isEdit ? 'Cannot edit code' : 'Required'} 
                disabled={isEdit} 
              />
            </Col>
            
            <Col md={6}>
              <UniversalSearchableDropdown 
                options={costNatureOptions} 
                value={form.cost_nature || ''} 
                label="Cost Nature" 
                onChange={(e) => set('cost_nature', e.target.value)} 
                showIcon={false} 
                hidePlaceholderOption 
              />
            </Col>
            
            <Col md={6}>
              <UniversalSearchableDropdown 
                options={parentOptions} 
                value={form.parent || ''} 
                label="Parent Category" 
                onChange={(e) => set('parent', e.target.value)} 
                placeholder="None" 
                showIcon={false} 
              />
            </Col>

            <Col md={12}>
              <UniversalSearchableDropdown 
                options={accountOptions} 
                value={form.default_gl_account || ''} 
                label="Default GL Account" 
                onChange={(e) => set('default_gl_account', e.target.value)} 
                placeholder="None" 
                showIcon={false} 
              />
            </Col>

            <Col md={12} className="mt-4">
              <Form.Check
                type="checkbox"
                id="is_active"
                label="Active Status"
                checked={Boolean(form.is_active)}
                onChange={(e) => set('is_active', e.target.checked)}
              />
              <Form.Text muted>
                Inactive categories will not appear in the budget line selectors.
              </Form.Text>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <><Spinner size="sm" className="me-2" />{isEdit ? 'Saving…' : 'Creating…'}</>
            ) : (
              isEdit ? 'Save Changes' : 'Create'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
