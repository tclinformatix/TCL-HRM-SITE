
import useUtilsOptions from '@/hooks/useUtilsOptions'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useState, useEffect } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalActions from '@/components/modals/ModalActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { openingStockApi } from '../utils/opening-stockApi'

export const OpeningStockCreateModal = ({ show, onHide, companyId }) => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // Dropdown options

  // Form states
  const [costCenter, setCostCenter] = useState('')
  const [project, setProject] = useState('')
  const [equityAccount, setEquityAccount] = useState('')
  const [warehouse, setWarehouse] = useState('')
  const [openingDate, setOpeningDate] = useState(() => new Date().toISOString().split('T')[0])
  const [remarks, setRemarks] = useState('')

  // Reset form states on open
  useEffect(() => {
    if (show) {
      setCostCenter('')
      setProject('')
      setEquityAccount('')
      setWarehouse('')
      setOpeningDate(new Date().toISOString().split('T')[0])
      setRemarks('')
    }
  }, [show])


  // Fetch warehouses dynamically when project is selected
  useEffect(() => {
    if (!show || !companyId || !project) {
      setWarehouse('')
    }
  }, [show, companyId, project])

  // Paginated, server-searchable pickers (opening-stock/utils keys)
  const costCenterField = useUtilsOptions(openingStockApi.getUtils, 'cost_centers', {
    params: { company_id: companyId }, enabled: !!show && !!companyId,
    labelKey: 'cost_center_name', searchParam: 'cost_center_search',
  })
  const projectField = useUtilsOptions(openingStockApi.getUtils, 'projects', {
    params: { company_id: companyId }, enabled: !!show && !!companyId,
    valueKey: 'project_code', labelKey: 'project_name', searchParam: 'project_search',
  })
  const accountField = useUtilsOptions(openingStockApi.getUtils, 'accounts', {
    params: { company_id: companyId }, enabled: !!show && !!companyId,
    labelKey: (acc) => (acc.code ? `${acc.code} - ${acc.name}` : acc.name), searchParam: 'account_search',
  })
  const warehouseField = useUtilsOptions(openingStockApi.getUtils, 'warehouses', {
    params: { company_id: companyId, project_code: project }, enabled: !!show && !!companyId && !!project,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })
  const costCenterOptions = costCenterField.options
  const projectOptions = projectField.options
  const accountOptions = accountField.options
  const warehouseOptions = warehouseField.options

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!project) {
      showToast('Project is required.', 'warning')
      return
    }
    if (!costCenter) {
      showToast('Cost Center is required.', 'warning')
      return
    }
    if (!equityAccount) {
      showToast('Equity Account is required.', 'warning')
      return
    }
    if (!warehouse) {
      showToast('Warehouse is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        warehouse_id: warehouse,
        cost_center_id: costCenter,
        equity_account_id: equityAccount,
        opening_date: openingDate || undefined,
        remarks: remarks || undefined,
        lines: [],
      }
      const res = await openingStockApi.create(payload)
      showToast('Opening Stock record created successfully.', 'success')
      onHide()
      if (res?.data?.id || res?.id) {
        router.push(`/inventory-management/opening-stock/${res?.data?.id || res?.id}?company=${companyId}`)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Opening Stock record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={() => !submitting && onHide()} backdrop="static" centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton={!submitting}>
          <Modal.Title className="fs-16 fw-semibold">Create Opening Stock</Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-3">
          <Row className="gy-3">
            <Col xs={12}>
              <UniversalSearchableDropdown
                {...projectField.dropdownProps}
                options={projectOptions}
                value={project}
                onChange={(e) => setProject(e.target.value)}
                label="Project"
                placeholder="Select Project"
                showIcon={false}
                required
              />
            </Col>

            <Col xs={12}>
              <UniversalSearchableDropdown
                {...warehouseField.dropdownProps}
                options={warehouseOptions}
                value={warehouse}
                onChange={(e) => setWarehouse(e.target.value)}
                label="Warehouse"
                placeholder="Select Warehouse"
                showIcon={false}
                required
                disabled={!project}
              />
              {!project && (
                <div className="text-muted fs-11 mt-1">
                  Please select a Project first to load warehouses.
                </div>
              )}
            </Col>

            <Col xs={12}>
              <UniversalSearchableDropdown
                {...costCenterField.dropdownProps}
                options={costCenterOptions}
                value={costCenter}
                onChange={(e) => setCostCenter(e.target.value)}
                label="Cost Center"
                placeholder="Select Cost Center"
                showIcon={false}
                required
              />
            </Col>

            <Col xs={12}>
              <UniversalSearchableDropdown
                {...accountField.dropdownProps}
                options={accountOptions}
                value={equityAccount}
                onChange={(e) => setEquityAccount(e.target.value)}
                label="Equity Account"
                placeholder="Select Equity Account"
                showIcon={false}
                required
              />
              <div className="text-muted fs-11 mt-1">
                Credited to balance the opening inventory value on approval (Dr each item
                category&apos;s inventory account / Cr this account) — typically an &quot;Opening
                Balance Equity&quot; or suspense account, not a bank or expense account.
              </div>
            </Col>

            <Col xs={12}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Opening Date</Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={openingDate}
                  onChange={(e) => setOpeningDate(e.target.value)}
                  required
                  max={new Date().toISOString().split('T')[0]}
                />
              </Form.Group>
            </Col>

            <Col xs={12}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter comments/remarks"
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="py-2">
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            cancelProps={{ icon: 'solar:close-circle-broken' }}
            primaryType="submit"
            primaryLabel="Create"
            primaryIcon="solar:diskette-broken"
            primaryLoading={submitting}
            primaryDisabled={submitting || !project || !costCenter || !warehouse || !equityAccount}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default OpeningStockCreateModal
