'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
  ceilTo3Decimals,
  handleFormError,
  showToast,
  todayDhaka,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import { equipmentLogApi } from '../../utils/siteApi';

const optionalStr = z.union([z.string(), z.number()]).optional().default('');

const equipmentSchema = z.object({
  project: z.coerce.string().min(1, 'Project is required.'),
  resource: optionalStr,
  log_date: z.string().min(1, 'Date is required.'),
  location_ref: optionalStr,
  operator_ref: optionalStr,
  working_hours: optionalStr,
  idle_hours: optionalStr,
  breakdown_hours: optionalStr,
  fuel_qty: optionalStr,
  fuel_cost: optionalStr,
  hire_cost: optionalStr,
  remarks: z.string().optional().default(''),
});

const numStr = (val) => (val != null ? Number(val).toString() : '');
const idStr = (val) => (val != null && val !== '' ? String(val) : '');

const buildDefaults = (record, isEdit) =>
  isEdit && record
    ? {
        project: idStr(record.project_code || record.project),
        resource: idStr(record.resource),
        log_date: record.log_date || '',
        working_hours: numStr(record.working_hours),
        idle_hours: numStr(record.idle_hours),
        breakdown_hours: numStr(record.breakdown_hours),
        fuel_qty: numStr(record.fuel_qty),
        fuel_cost: numStr(record.fuel_cost),
        hire_cost: numStr(record.hire_cost),
        operator_ref: idStr(record.operator_ref),
        location_ref: idStr(record.location_ref),
        remarks: record.remarks || '',
      }
    : {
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
      };

const EquipmentModal = ({ show, onHide, companyId: propCompanyId, record, onSaved }) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope();
  const companyId = propCompanyId || scopeCompanyId || '';
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!record;
  const modalCompanyId = show ? (companyId || record?.company || '') : '';

  const form = useForm({
    resolver: zodResolver(equipmentSchema),
    defaultValues: buildDefaults(null, false),
  });

  const { reset } = form;

  useEffect(() => {
    if (show) {
      reset(buildDefaults(record, isEdit));
    }
  }, [show, record, isEdit, reset]);

  const submit = async (values) => {
    setSubmitting(true);
    try {
      const formatDecimal = (val) => {
        if (val === undefined || val === null || val === '') return '0.000';
        return ceilTo3Decimals(Number(val)).toFixed(3);
      };

      const payload = {
        company: companyId || record?.company,
        project: values.project,
        resource: values.resource || null,
        log_date: values.log_date,
        working_hours: formatDecimal(values.working_hours),
        idle_hours: formatDecimal(values.idle_hours),
        breakdown_hours: formatDecimal(values.breakdown_hours),
        fuel_qty: formatDecimal(values.fuel_qty),
        fuel_cost: formatDecimal(values.fuel_cost),
        hire_cost: formatDecimal(values.hire_cost),
        operator_ref: values.operator_ref || null,
        location_ref: values.location_ref || null,
        remarks: values.remarks || '',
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
      handleFormError(err, form, {
        fallbackMessage: `Failed to ${isEdit ? 'update' : 'create'} equipment log.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      form={form}
      title={isEdit ? 'Edit Equipment Log' : 'New Equipment Log'}
      onSubmit={submit}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      submitting={submitting}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFDropdown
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
            placeholder="Search and select project..."
            disabled={isEdit}
            required
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="resource"
            type="construction_equip_resource"
            label="Resource (Equipment)"
            utilsApi={equipmentLogApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="resource"
            valueKey="id"
            labelKey={(item) => `${item.name} (${item.code})`}
            placeholder="Search and select resource..."
          />
        </Col>
        <Col md={4}>
          <RHFDatePicker name="log_date" label="Date" required />
        </Col>
        <Col md={4}>
          <RHFDropdown
            name="location_ref"
            type="construction_equip_location"
            label="Location"
            utilsApi={equipmentLogApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="location"
            valueKey="id"
            labelKey="location_name"
            placeholder="Search and select location..."
          />
        </Col>
        <Col md={4}>
          <RHFDropdown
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
            placeholder="Search and select operator..."
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="working_hours" label="Working Hours" step="0.001" min={0} placeholder="0.000" />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="idle_hours" label="Idle Hours" step="0.001" min={0} placeholder="0.000" />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="breakdown_hours" label="Breakdown Hours" step="0.001" min={0} placeholder="0.000" />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="fuel_qty" label="Fuel Qty" step="0.001" min={0} placeholder="0.000" />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="fuel_cost" label="Fuel Cost" step="0.001" min={0} placeholder="0.000" />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="hire_cost" label="Hire Cost" step="0.001" min={0} placeholder="0.000" />
        </Col>
        <Col md={12}>
          <RHFTextarea name="remarks" label="Remarks" rows={2} placeholder="Enter remarks..." />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default EquipmentModal;
