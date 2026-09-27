'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import { showToast } from '@/utils/toast'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { variationOrderApi } from '../../../utils/constructionApi'
import { ceilTo3Decimals } from '@/utils/numberFormatter'

const CreateVoModal = ({ show, onHide, companyId, onSaved }) => {
  const [selectedProject, setSelectedProject] = useState('')
  const [selectedContract, setSelectedContract] = useState('')
  const [selectedScopeCR, setSelectedScopeCR] = useState('')
  const [form, setForm] = useState({
    vo_type: 'addition',
    vo_no: '',
    title: '',
    description: '',
    justification: '',
    contract_value_impact: '',
    time_impact_days: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
    fetchers,
    handleClearFilters,
  } = useDependencyDropdowns(variationOrderApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      responseKey: 'projects',
      queryParamKey: 'project_code',
      value: selectedProject,
      valueKey: 'project_code',
      labelKey: (p) => `${p.project_name} (${p.project_code})`,
    },
    contract: {
      dependsOn: 'company',
      apiKey: 'contract',
      queryParamKey: 'contract',
      value: selectedContract,
      valueKey: 'id',
      labelKey: (c) => `${c.contract_no} — ${c.title}`,
    },
    scope_change_request: {
      dependsOn: 'project',
      apiKey: 'scope_change_request',
      queryParamKey: 'project_code',
      value: selectedScopeCR,
      valueKey: 'id',
      labelKey: (cr) => `${cr.cr_number} — ${cr.title}`,
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show) {
      setSelectedProject('')
      setSelectedContract('')
      setSelectedScopeCR('')
      setForm({
        vo_type: 'addition',
        vo_no: '',
        title: '',
        description: '',
        justification: '',
        contract_value_impact: '',
        time_impact_days: '',
      })
      handleClearFilters()
    }
  }, [show, handleClearFilters])

  const filteredContracts = useMemo(() => {
    const list = options.contract || []
    if (selectedProject) {
      return list.filter((c) => String(c.project_code || c.project) === String(selectedProject))
    }
    return list
  }, [options.contract, selectedProject])

  const onProjectChange = (projCode) => {
    setSelectedProject(projCode)
    setSelectedContract('')
    setSelectedScopeCR('')
  }

  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))

  const submit = async (e) => {
    e.preventDefault()
    if (!selectedContract || !form.title) {
      showToast('Contract and title are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        contract: selectedContract,
        vo_no: form.vo_no || undefined,
        title: form.title,
        description: form.description || '',
        justification: form.justification || '',
        vo_type: form.vo_type,
        contract_value_impact: form.contract_value_impact ? ceilTo3Decimals(form.contract_value_impact).toFixed(3) : '0.000',
        time_impact_days: form.time_impact_days ? Number(form.time_impact_days) : 0,
        scope_change_request: selectedScopeCR || null,
      }
      const created = await variationOrderApi.create(payload)
      showToast('Variation order created successfully.', 'success')
      onSaved((created?.data || created)?.id)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create VO.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const voTypeChoices = [
    {
 value: 'addition',
label: 'Addition' 
},
    {
 value: 'omission',
label: 'Omission' 
},
    {
 value: 'rate_change',
label: 'Rate Change' 
},
    {
 value: 'extra_item',
label: 'Extra Item' 
},
  ]

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Variation Order</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Project <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={options.project || []}
                fetchOptions={fetchers.project}
                value={selectedProject}
                onChange={(e) => onProjectChange(e.target.value)}
                placeholder="Select project"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Contract <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={filteredContracts}
                fetchOptions={fetchers.contract}
                value={selectedContract}
                onChange={(e) => setSelectedContract(e.target.value)}
                placeholder={selectedProject ? "Select contract" : "Select a project first"}
                showIcon={false}
                valueKey="value"
                labelKey="label"
                disabled={!selectedProject}
              />
            </Col>
            <Col md={6}>
              <Form.Label>VO Number</Form.Label>
              <Form.Control
                value={form.vo_no ?? ''}
                onChange={(e) => set('vo_no', e.target.value)}
                placeholder="Optional (auto-generated if empty)"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Title <span className="text-danger">*</span></Form.Label>
              <Form.Control
                value={form.title ?? ''}
                onChange={(e) => set('title', e.target.value)}
                placeholder="VO Title"
                required
              />
            </Col>
            <Col md={4}>
              <Form.Label>VO Type</Form.Label>
              <UniversalSearchableDropdown
                options={voTypeChoices}
                value={form.vo_type ?? ''}
                onChange={(e) => set('vo_type', e.target.value)}
                placeholder="Select VO Type"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Value Impact (signed)</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.contract_value_impact ?? ''}
                onChange={(e) => set('contract_value_impact', e.target.value)}
                placeholder="e.g. 500000 or -200000"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Time Impact (days)</Form.Label>
              <Form.Control
                type="number"
                value={form.time_impact_days ?? ''}
                onChange={(e) => set('time_impact_days', e.target.value)}
                placeholder="e.g. 30"
              />
            </Col>
            <Col md={12}>
              <Form.Label>Scope Change Request</Form.Label>
              <UniversalSearchableDropdown
                options={options.scope_change_request || []}
                fetchOptions={fetchers.scope_change_request}
                value={selectedScopeCR}
                onChange={(e) => setSelectedScopeCR(e.target.value)}
                placeholder={selectedProject ? "Select Scope Change Request (optional)" : "Select a project first"}
                showIcon={false}
                valueKey="value"
                labelKey="label"
                disabled={!selectedProject}
              />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.description ?? ''}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Enter description"
              />
            </Col>
            <Col md={12}>
              <Form.Label>Justification</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.justification ?? ''}
                onChange={(e) => set('justification', e.target.value)}
                placeholder="Enter justification"
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel="Create VO"
          submitting={submitting}
          submitDisabled={!selectedContract || !form.title}
        />
      </Form>
    </Modal>
  )
}

export default CreateVoModal
