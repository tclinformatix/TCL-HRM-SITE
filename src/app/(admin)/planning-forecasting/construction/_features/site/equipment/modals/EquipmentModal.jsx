'use client';

import { useEffect, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import {
  AppModal,
  GlobalDropdown,
  UniversalDatePicker,
  readEventValue,
  showToast,
  todayDhaka,
  useWorkspaceScope,
} from '@/core';
import { ceilTo3Decimals } from '@/utils/numberFormatter';
import { equipmentLogApi } from '../../utils/siteApi';

const EquipmentModal = ({ show, onHide, companyId: propCompanyId, record, onSaved }) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope();
  const companyId = propCompanyId || scopeCompanyId || '';
  const [form, setForm] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!record;
  const modalCompanyId = show ? (companyId || record?.company || '') : '';

  useEffect(() => {
    if (show) {
      if (isEdit) {
        setForm({
          project: record.project_code || record.project || '',
          resource: record.resource || '',
          log_date: record.log_date || '',
          working_hours: record.working_hours != null ? Number(record.working_hours).toString() : '',
          idle_hours: record.idle_hours != null ? Number(record.idle_hours).toString() : '',
          breakdown_hours: record.breakdown_hours != null ? Number(record.breakdown_hours).toString() : '',
          fuel_qty: record.fuel_qty != null ? Number(record.fuel_qty).toString() : '',
          fuel_cost: record.fuel_cost != null ? Number(record.fuel_cost).toString() : '',
          hire_cost: record.hire_cost != null ? Number(record.hire_cost).toString() : '',
          operator_ref: record.operator_ref || '',
          location_ref: record.location_ref || '',
          remarks: record.remarks || '',
        });
      } else {
        setForm({
          log_date: todayDhaka(),
          working_hours: '',
          idle_hours: '',
          breakdown_hours: '',
          fuel_qty: '',
          fuel_cost: '',
          hire_cost: '',
          project: '',
          resource: '',
          operator_ref: '',
          location_ref: '',
          remarks: '',
        });
      }
    }
  }, [show, record, isEdit]);

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.project) {
      showToast('Project is required.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const formatDecimal = (val) => {
        if (val === undefined || val === null || val === '') return '0.000';
        return ceilTo3Decimals(Number(val)).toFixed(3);
      };

      const payload = {
        company: companyId || record?.company,
        project: form.project,
        resource: form.resource || null,
        log_date: form.log_date,
        working_hours: formatDecimal(form.working_hours),
        idle_hours: formatDecimal(form.idle_hours),
        breakdown_hours: formatDecimal(form.breakdown_hours),
        fuel_qty: formatDecimal(form.fuel_qty),
        fuel_cost: formatDecimal(form.fuel_cost),
        hire_cost: formatDecimal(form.hire_cost),
        operator_ref: form.operator_ref || null,
        location_ref: form.location_ref || null,
        remarks: form.remarks || '',
      };

      if (isEdit) {
        await equipmentLogApi.update(record.id, payload);
        showToast('Equipment log updated successfully.', 'success');
      } else {
        await equipmentLogApi.create(payload);
        showToast('Equipment log created successfully.', 'success');
      }

      onSaved();
      onHide();
    } catch (err) {
      showToast(err.message || `Failed to ${isEdit ? 'update' : 'create'} equipment log.`, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Equipment Log' : 'New Equipment Log'}
      onSubmit={submit}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      submitting={submitting}
    >
      <Row className="g-3">
        <Col md={6}>
          <GlobalDropdown
            name="project"
            type="construction_equip_project"
            label="Project"
            utilsApi={equipmentLogApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="project"
            responseKey="projects"
            valueKey="project_code"
            labelKey={(item) => `${item.project_name} (${item.project_code})`}
            value={form.project || ''}
            onChange={(val) => set('project', readEventValue(val))}
            placeholder="Search and select project..."
            showIcon={false}
            disabled={isEdit}
            required
          />
        </Col>
        <Col md={6}>
          <GlobalDropdown
            name="resource"
            type="construction_equip_resource"
            label="Resource (Equipment)"
            utilsApi={equipmentLogApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="resource"
            valueKey="id"
            labelKey={(item) => `${item.name} (${item.code})`}
            value={form.resource || ''}
            onChange={(val) => set('resource', readEventValue(val))}
            placeholder="Search and select resource..."
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <Form.Label>Date <span className="text-danger">*</span></Form.Label>
          <UniversalDatePicker
            type="date"
            value={form.log_date || ''}
            onChange={(e) => set('log_date', e.target.value)}
            required
          />
        </Col>
        <Col md={4}>
          <GlobalDropdown
            name="location_ref"
            type="construction_equip_location"
            label="Location"
            utilsApi={equipmentLogApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="location"
            valueKey="id"
            labelKey="location_name"
            value={form.location_ref || ''}
            onChange={(val) => set('location_ref', readEventValue(val))}
            placeholder="Search and select location..."
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <GlobalDropdown
            name="operator_ref"
            type="construction_equip_employee"
            label="Operator (Employee)"
            utilsApi={equipmentLogApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="employee"
            responseKey="employees"
            valueKey="employee_id"
            labelKey={(item) => `${item.employee_full_name} (${item.employee_id})`}
            value={form.operator_ref || ''}
            onChange={(val) => set('operator_ref', readEventValue(val))}
            placeholder="Search and select operator..."
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <Form.Label>Working Hours</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.working_hours || ''}
            onChange={(e) => set('working_hours', e.target.value)}
            placeholder="0.000"
          />
        </Col>
        <Col md={4}>
          <Form.Label>Idle Hours</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.idle_hours || ''}
            onChange={(e) => set('idle_hours', e.target.value)}
            placeholder="0.000"
          />
        </Col>
        <Col md={4}>
          <Form.Label>Breakdown Hours</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.breakdown_hours || ''}
            onChange={(e) => set('breakdown_hours', e.target.value)}
            placeholder="0.000"
          />
        </Col>
        <Col md={4}>
          <Form.Label>Fuel Qty</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.fuel_qty || ''}
            onChange={(e) => set('fuel_qty', e.target.value)}
            placeholder="0.000"
          />
        </Col>
        <Col md={4}>
          <Form.Label>Fuel Cost</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.fuel_cost || ''}
            onChange={(e) => set('fuel_cost', e.target.value)}
            placeholder="0.000"
          />
        </Col>
        <Col md={4}>
          <Form.Label>Hire Cost</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.hire_cost || ''}
            onChange={(e) => set('hire_cost', e.target.value)}
            placeholder="0.000"
          />
        </Col>
        <Col md={12}>
          <Form.Label>Remarks</Form.Label>
          <Form.Control
            as="textarea"
            rows={2}
            value={form.remarks || ''}
            onChange={(e) => set('remarks', e.target.value)}
            placeholder="Enter remarks..."
          />
        </Col>
      </Row>
    </AppModal>
  );
};

export default EquipmentModal;
