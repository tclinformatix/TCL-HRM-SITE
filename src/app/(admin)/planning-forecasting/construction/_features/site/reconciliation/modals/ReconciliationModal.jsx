'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  ceilTo3Decimals,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import { materialReconciliationApi } from '../../utils/siteApi';

const optionalStr = z.union([z.string(), z.number()]).optional().default('');

const reconciliationSchema = z.object({
  project: z.coerce.string().min(1, 'Project is required.'),
  boq_line: optionalStr,
  item_ref: optionalStr,
  period_from: z.string().optional().default(''),
  period_to: z.string().optional().default(''),
  theoretical_qty: optionalStr,
  issued_qty: optionalStr,
  consumed_qty: optionalStr,
  measured_output_qty: optionalStr,
  rate: optionalStr,
  wastage_value: optionalStr,
});

const numStr = (val) => (val != null ? Number(val).toString() : '');
const idStr = (val) => (val != null && val !== '' ? String(val) : '');

const buildDefaults = (record, isEdit) =>
  isEdit && record
    ? {
        project: idStr(record.project_code || record.project),
        boq_line: idStr(record.boq_line),
        item_ref: idStr(record.item_ref),
        theoretical_qty: numStr(record.theoretical_qty),
        issued_qty: numStr(record.issued_qty),
        consumed_qty: numStr(record.consumed_qty),
        measured_output_qty: numStr(record.measured_output_qty),
        wastage_value: numStr(record.wastage_value),
        rate: numStr(record.rate),
        period_from: record.period_from || '',
        period_to: record.period_to || '',
      }
    : {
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
      };

const ReconciliationModal = ({ show, onHide, companyId: propCompanyId, record, onSaved }) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope();
  const companyId = propCompanyId || scopeCompanyId || '';
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!record;
  const modalCompanyId = show ? (companyId || record?.company || '') : '';

  const form = useForm({
    resolver: zodResolver(reconciliationSchema),
    defaultValues: buildDefaults(null, false),
  });

  const { reset, watch } = form;
  const projectValue = watch('project') || '';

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
        boq_line: values.boq_line || null,
        item_ref: values.item_ref || null,
        theoretical_qty: formatDecimal(values.theoretical_qty),
        issued_qty: formatDecimal(values.issued_qty),
        consumed_qty: formatDecimal(values.consumed_qty),
        measured_output_qty: formatDecimal(values.measured_output_qty),
        wastage_value: formatDecimal(values.wastage_value),
        rate: formatDecimal(values.rate),
        period_from: values.period_from || null,
        period_to: values.period_to || null,
      };

      if (isEdit) {
        await materialReconciliationApi.update(record.id, payload);
        showToast('Material reconciliation updated successfully.', 'success');
      } else {
        await materialReconciliationApi.create(payload);
        showToast('Material reconciliation created successfully.', 'success');
      }

      onSaved();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: `Failed to ${isEdit ? 'update' : 'create'} material reconciliation.`,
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
          <RHFDropdown
            name="project"
            type="construction_recon_project"
            label="Project"
            utilsApi={materialReconciliationApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="project"
            responseKey="projects"
            valueKey="project_code"
            labelKey={(item) => `${item.project_name} (${item.project_code})`}
            placeholder="Search and select project..."
            resetFieldsOnChange={['boq_line']}
            disabled={isEdit}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="boq_line"
            type="construction_recon_boq_line"
            label="BOQ Line"
            utilsApi={materialReconciliationApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="boq_line"
            responseKey="boq_line"
            dependencies={{ project_code: projectValue }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey={(item) => `${item.code} - ${item.item_name}`}
            placeholder="Search and select BOQ line..."
            disabledPlaceholder="Select project first"
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="item_ref"
            type="construction_recon_item"
            label="Item / Material"
            utilsApi={materialReconciliationApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="item"
            responseKey="key"
            valueKey="id"
            labelKey={(item) => `${item.name} (${item.sku})`}
            placeholder="Search and select item..."
          />
        </Col>

        <Col md={3}>
          <RHFDatePicker name="period_from" label="Period From" />
        </Col>

        <Col md={3}>
          <RHFDatePicker name="period_to" label="Period To" />
        </Col>

        <Col md={3}>
          <RHFNumberInput name="theoretical_qty" label="Theoretical Qty" step="0.001" min={0} placeholder="0.000" />
        </Col>

        <Col md={3}>
          <RHFNumberInput name="issued_qty" label="Issued Qty" step="0.001" min={0} placeholder="0.000" />
        </Col>

        <Col md={3}>
          <RHFNumberInput name="consumed_qty" label="Consumed Qty" step="0.001" min={0} placeholder="0.000" />
        </Col>

        <Col md={3}>
          <RHFNumberInput name="measured_output_qty" label="Measured Output Qty" step="0.001" min={0} placeholder="0.000" />
        </Col>

        <Col md={3}>
          <RHFNumberInput name="rate" label="Rate" step="0.001" min={0} placeholder="0.000" />
        </Col>

        <Col md={3}>
          <RHFNumberInput name="wastage_value" label="Wastage Value" step="0.001" min={0} placeholder="0.000" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default ReconciliationModal;
