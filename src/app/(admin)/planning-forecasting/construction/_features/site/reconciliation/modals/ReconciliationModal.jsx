'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { materialReconciliationApi } from '../../utils/siteApi'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'

const ReconciliationModal = ({ show, onHide, companyId, record, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const isEdit = !!record

  const {
    options,
    fetchers,
    hasMoreMap,
    nextUrlMap,
  } = useDependencyDropdowns(materialReconciliationApi.getUtils, {
    company: {
      value: show ? (companyId || record?.company || '') : '',
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      value: form.project || '',
      queryParamKey: 'project_code',
      apiKey: 'project',
      responseKey: 'projects',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    boq_line: {
      dependsOn: 'project',
      value: form.boq_line || '',
      apiKey: 'boq_line',
      responseKey: 'boq_line',
      valueKey: 'id',
      labelKey: (item) => `${item.code} - ${item.item_name}`,
    },
    item: {
      dependsOn: 'company',
      value: form.item_ref || '',
      apiKey: 'item',
      responseKey: 'key',
      valueKey: 'id',
      labelKey: (item) => `${item.name} (${item.sku})`,
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show) {
      if (isEdit) {
        setForm({
          project: record.project_code || record.project || '',
          boq_line: record.boq_line || '',
          item_ref: record.item_ref || '',
          theoretical_qty: record.theoretical_qty != null ? Number(record.theoretical_qty).toString() : '',
          issued_qty: record.issued_qty != null ? Number(record.issued_qty).toString() : '',
          consumed_qty: record.consumed_qty != null ? Number(record.consumed_qty).toString() : '',
          measured_output_qty: record.measured_output_qty != null ? Number(record.measured_output_qty).toString() : '',
          wastage_value: record.wastage_value != null ? Number(record.wastage_value).toString() : '',
          rate: record.rate != null ? Number(record.rate).toString() : '',
          period_from: record.period_from || '',
          period_to: record.period_to || '',
        })
      } else {
        setForm({
          project: '',
          boq_line: '',
          item_ref: '',
          theoretical_qty: '',
          issued_qty: '',
          consumed_qty: '',
          measured_output_qty: '',
          wastage_value: '',
          rate: '',
          period_from: '',
          period_to: '',
        })
      }
    }
  }, [show, record, isEdit])

  const set = (k, v) => setForm((f) => {
    const updated = {
      ...f,
      [k]: v,
    }
    // If project changes, reset BOQ line
    if (k === 'project') {
      updated.boq_line = ''
    }
    return updated
  })

  const submit = async (e) => {
    e.preventDefault()
    if (!form.project) {
      showToast('Project is required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const formatDecimal = (val) => {
        if (val === undefined || val === null || val === '') return '0.000'
        return ceilTo3Decimals(Number(val)).toFixed(3)
      }

      const payload = {
        company: companyId || record?.company,
        project: form.project,
        boq_line: form.boq_line || null,
        item_ref: form.item_ref || null,
        theoretical_qty: formatDecimal(form.theoretical_qty),
        issued_qty: formatDecimal(form.issued_qty),
        consumed_qty: formatDecimal(form.consumed_qty),
        measured_output_qty: formatDecimal(form.measured_output_qty),
        wastage_value: formatDecimal(form.wastage_value),
        rate: formatDecimal(form.rate),
        period_from: form.period_from || null,
        period_to: form.period_to || null,
      }

      if (isEdit) {
        await materialReconciliationApi.update(record.id, payload)
        showToast('Material reconciliation updated successfully.', 'success')
      } else {
        await materialReconciliationApi.create(payload)
        showToast('Material reconciliation created successfully.', 'success')
      }

      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || `Failed to ${isEdit ? 'update' : 'create'} material reconciliation.`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Material Reconciliation' : 'New Material Reconciliation'}
      onSubmit={submit}
      submitLabel={isEdit ? 'Save Changes' : 'Record'}
      submitting={submitting}
    >
      <InfoAlert variant="info" className="mb-3">
        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
        Wastage qty / % / value compute automatically from theoretical vs consumed.
      </InfoAlert>

      <Row className="g-3">
        <Col md={6}>
          <Form.Label>Project <span className="text-danger">*</span></Form.Label>
          <UniversalSearchableDropdown
            options={options.project || []}
            fetchOptions={fetchers.project}
            hasMore={hasMoreMap.project}
            nextUrl={nextUrlMap.project}
            value={form.project || ''}
            onChange={(e) => set('project', e.target.value)}
            placeholder="Search and select project..."
            showIcon={false}
            valueKey="value"
            labelKey="label"
            disabled={isEdit}
          />
        </Col>

        <Col md={6}>
          <Form.Label>BOQ Line</Form.Label>
          <UniversalSearchableDropdown
            options={options.boq_line || []}
            fetchOptions={fetchers.boq_line}
            hasMore={hasMoreMap.boq_line}
            nextUrl={nextUrlMap.boq_line}
            value={form.boq_line || ''}
            onChange={(e) => set('boq_line', e.target.value)}
            placeholder={form.project ? "Search and select BOQ line..." : "Select project first"}
            showIcon={false}
            valueKey="value"
            labelKey="label"
            disabled={!form.project}
          />
        </Col>

        <Col md={6}>
          <Form.Label>Item / Material</Form.Label>
          <UniversalSearchableDropdown
            options={options.item || []}
            fetchOptions={fetchers.item}
            hasMore={hasMoreMap.item}
            nextUrl={nextUrlMap.item}
            value={form.item_ref || ''}
            onChange={(e) => set('item_ref', e.target.value)}
            placeholder="Search and select item..."
            showIcon={false}
            valueKey="value"
            labelKey="label"
          />
        </Col>

        <Col md={3}>
          <Form.Label>Period From</Form.Label>
          <UniversalDatePicker
            type="date"
            value={form.period_from || ''}
            onChange={(e) => set('period_from', e.target.value)}
          />
        </Col>

        <Col md={3}>
          <Form.Label>Period To</Form.Label>
          <UniversalDatePicker
            type="date"
            value={form.period_to || ''}
            onChange={(e) => set('period_to', e.target.value)}
          />
        </Col>

        <Col md={3}>
          <Form.Label>Theoretical Qty</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.theoretical_qty || ''}
            onChange={(e) => set('theoretical_qty', e.target.value)}
            placeholder="0.000"
          />
        </Col>

        <Col md={3}>
          <Form.Label>Issued Qty</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.issued_qty || ''}
            onChange={(e) => set('issued_qty', e.target.value)}
            placeholder="0.000"
          />
        </Col>

        <Col md={3}>
          <Form.Label>Consumed Qty</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.consumed_qty || ''}
            onChange={(e) => set('consumed_qty', e.target.value)}
            placeholder="0.000"
          />
        </Col>

        <Col md={3}>
          <Form.Label>Measured Output Qty</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.measured_output_qty || ''}
            onChange={(e) => set('measured_output_qty', e.target.value)}
            placeholder="0.000"
          />
        </Col>

        <Col md={3}>
          <Form.Label>Rate</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.rate || ''}
            onChange={(e) => set('rate', e.target.value)}
            placeholder="0.000"
          />
        </Col>

        <Col md={3}>
          <Form.Label>Wastage Value</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.wastage_value || ''}
            onChange={(e) => set('wastage_value', e.target.value)}
            placeholder="0.000"
          />
        </Col>
      </Row>
    </AppModal>
  )
}

export default ReconciliationModal
