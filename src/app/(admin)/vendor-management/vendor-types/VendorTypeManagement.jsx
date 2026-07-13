'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Row, Col, Form, Modal } from 'react-bootstrap'
import LoadingComponent from '@/components/ui/LoadingComponent'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { vendorApi } from '../vendors/utils/vendorApi'
import { toArray, DATA_TYPES } from '../vendors/utils/helper'
import { useVendorTypeTableConfig, useVendorTypeAttributeTableConfig } from './useVendorTypeTableConfig'

const EMPTY_TYPE = { code: '', name: '', description: '', is_active: true }
const EMPTY_ATTR = { key: '', label: '', data_type: 'TEXT', is_required: false, options: '', order: 0 }

const VendorTypeManagement = ({ uiPermissions }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [typeForm, setTypeForm] = useState(EMPTY_TYPE)
  const [editingType, setEditingType] = useState(null)
  const [selected, setSelected] = useState(null)

  const [activeType, setActiveType] = useState(null)
  const [attrForm, setAttrForm] = useState(EMPTY_ATTR)

  const typeModal = useModal()
  const attrModal = useModal()
  const deleteConfirm = useModal()

  const companyId = searchParams.get('company') || ''

  useEffect(() => {
    ;(async () => {
      try {
        const data = await vendorApi.lookups.companies()
        const list = toArray(data?.companies ?? data)
        setCompanies(list)
        const current = searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) patchUrl({ company: String(list[0].id) })
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const loadTypes = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const res = await vendorApi.types.fetch(companyId)
      setTypes(toArray(res?.results ?? res))
    } catch (err) {
      showToast(err.message || 'Failed to load vendor types', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => { loadTypes() }, [loadTypes])

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const openCreate = () => { setEditingType(null); setTypeForm(EMPTY_TYPE); typeModal.show() }

  const openEdit = useCallback((record) => {
    setEditingType(record)
    setTypeForm({
      code: record.code, name: record.name,
      description: record.description || '', is_active: record.is_active,
    })
    typeModal.show()
  }, [typeModal])

  const saveType = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingType) {
        await vendorApi.types.update(editingType.id, companyId, typeForm)
        showToast('Vendor type updated', 'success')
      } else {
        await vendorApi.types.create(companyId, typeForm)
        showToast('Vendor type created', 'success')
      }
      typeModal.hide()
      loadTypes()
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const openAttrs = useCallback(async (record) => {
    try {
      setActiveType(await vendorApi.types.detail(record.id, companyId))
      setAttrForm(EMPTY_ATTR)
      attrModal.show()
    } catch (err) {
      showToast(err.message || 'Failed to load type', 'danger')
    }
  }, [companyId, attrModal])

  const refreshActiveType = async () => {
    setActiveType(await vendorApi.types.detail(activeType.id, companyId))
    loadTypes()
  }

  const addAttr = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await vendorApi.types.upsertAttribute(activeType.id, companyId, {
        ...attrForm,
        options: attrForm.options
          ? attrForm.options.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      })
      showToast('Attribute saved', 'success')
      setAttrForm(EMPTY_ATTR)
      await refreshActiveType()
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const removeAttr = useCallback(async (attribute) => {
    try {
      await vendorApi.types.deleteAttribute(activeType.id, companyId, attribute.id)
      setActiveType(await vendorApi.types.detail(activeType.id, companyId))
      loadTypes()
    } catch (err) {
      showToast(err.message || 'Delete failed', 'danger')
    }
  }, [activeType, companyId, loadTypes])

  const { columns: attrColumns, actions: attrActions } = useVendorTypeAttributeTableConfig({
    can: uiPermissions, onDelete: removeAttr,
  })

  const onDeleteRequest = useCallback((record) => {
    setSelected(record)
    deleteConfirm.show()
  }, [deleteConfirm])

  const onDeleteConfirm = async () => {
    setSubmitting(true)
    try {
      await vendorApi.types.remove(selected.id, companyId)
      showToast('Vendor type deleted', 'success')
      deleteConfirm.hide()
      loadTypes()
    } catch (err) {
      showToast(err.message || 'Delete failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions } = useVendorTypeTableConfig({
    can: uiPermissions, onAttributes: openAttrs, onEdit: openEdit, onDelete: onDeleteRequest,
  })

  const headerActions = useMemo(
    () => (
      <AppButton
        variant="primary"
        icon="solar:add-circle-broken"
        disabled={!companyId || !uiPermissions.canCreate}
        onClick={openCreate}
      >
        New Type
      </AppButton>
    ),
    [companyId, uiPermissions.canCreate], // eslint-disable-line react-hooks/exhaustive-deps
  )

  const isSelectLike = ['SELECT', 'MULTISELECT'].includes(attrForm.data_type)

  if (initLoading) {
    return <LoadingComponent subName="Vendor Management" title="Vendor Types" message="Loading companies…" />
  }

  return (
    <div>
      <div className="p-3 border-bottom bg-light-subtle">
        <Row className="g-2">
          <Col md={4}>
            <UniversalSearchableDropdown
              label="Company"
              options={companyOptions}
              value={companyId}
              onChange={(e) => patchUrl({ company: e.target.value })}
              placeholder="Select company..."
              showIcon={false}
              isClearable={false}
            />
          </Col>
        </Row>
      </div>

      <SmartTableSection
        label="Vendor Types"
        data={types}
        columns={columns}
        actions={actions}
        tableLoading={loading}
        company={companyId}
        hideSubHeader
        emptyText="No vendor types."
        selectCompanyText="Select a company to load vendor types."
        headerActions={headerActions}
      />

      {/* Create / edit type */}
      <Modal show={typeModal.open} onHide={typeModal.hide} centered>
        <Form onSubmit={saveType}>
          <Modal.Header closeButton>
            <Modal.Title className="fs-16">{editingType ? 'Edit Vendor Type' : 'New Vendor Type'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col md={12}>
                <Form.Label>Code <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  className="font-monospace"
                  value={typeForm.code}
                  onChange={(e) => setTypeForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="e.g. FABRICATOR"
                  required
                  disabled={Boolean(editingType)}
                />
              </Col>
              <Col md={12}>
                <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  value={typeForm.name}
                  onChange={(e) => setTypeForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
              </Col>
              <Col md={12}>
                <Form.Label>Description</Form.Label>
                <Form.Control
                  as="textarea" rows={2}
                  value={typeForm.description}
                  onChange={(e) => setTypeForm((f) => ({ ...f, description: e.target.value }))}
                />
              </Col>
              <Col md={12}>
                <Form.Check
                  type="switch" label="Active"
                  checked={!!typeForm.is_active}
                  onChange={(e) => setTypeForm((f) => ({ ...f, is_active: e.target.checked }))}
                />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <AppButton variant="light" onClick={typeModal.hide} disabled={submitting}>Cancel</AppButton>
            <AppButton variant="primary" type="submit" loading={submitting}>
              {editingType ? 'Save' : 'Create'}
            </AppButton>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Attribute builder */}
      <Modal show={attrModal.open} onHide={attrModal.hide} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title className="fs-16">Attributes — {activeType?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <SmartTableSection
            data={activeType?.attributes || []}
            columns={attrColumns}
            actions={attrActions}
            company={companyId}
            showSerial={false}
            hideSubHeader
            emptyText="No attributes yet."
          />

          <Form onSubmit={addAttr} className="border-top pt-3">
            <Row className="g-2 align-items-end">
              <Col md={3}>
                <Form.Label className="fs-12">Key <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  className="font-monospace"
                  value={attrForm.key}
                  onChange={(e) => setAttrForm((f) => ({ ...f, key: e.target.value }))}
                  placeholder="trade_license"
                  required
                />
              </Col>
              <Col md={3}>
                <Form.Label className="fs-12">Label <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  value={attrForm.label}
                  onChange={(e) => setAttrForm((f) => ({ ...f, label: e.target.value }))}
                  required
                />
              </Col>
              <Col md={2}>
                <Form.Label className="fs-12">Type</Form.Label>
                <Form.Select
                  value={attrForm.data_type}
                  onChange={(e) => setAttrForm((f) => ({ ...f, data_type: e.target.value }))}
                >
                  {DATA_TYPES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                </Form.Select>
              </Col>
              <Col md={3}>
                <Form.Label className="fs-12">Options (comma-separated)</Form.Label>
                <Form.Control
                  value={attrForm.options}
                  onChange={(e) => setAttrForm((f) => ({ ...f, options: e.target.value }))}
                  disabled={!isSelectLike}
                  placeholder={isSelectLike ? 'A, B, C' : '—'}
                />
              </Col>
              <Col md={1}>
                <Form.Check
                  className="mb-2"
                  label="Req"
                  checked={attrForm.is_required}
                  onChange={(e) => setAttrForm((f) => ({ ...f, is_required: e.target.checked }))}
                />
              </Col>
            </Row>
            <div className="mt-2 text-end">
              <AppButton variant="primary" type="submit" icon="solar:add-circle-broken" loading={submitting}>
                Add Attribute
              </AppButton>
            </div>
          </Form>

          <div className="mt-3 d-flex align-items-center gap-1 text-muted fs-12">
            <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
            These become the fields shown when this type is selected on a vendor.
          </div>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={attrModal.hide}>Close</AppButton>
        </Modal.Footer>
      </Modal>

      <ActionConfirmModal
        show={deleteConfirm.open}
        onHide={deleteConfirm.hide}
        onConfirm={onDeleteConfirm}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Delete this vendor type?"
        itemName={selected?.name}
        submitting={submitting}
      />
    </div>
  )
}

export default VendorTypeManagement
