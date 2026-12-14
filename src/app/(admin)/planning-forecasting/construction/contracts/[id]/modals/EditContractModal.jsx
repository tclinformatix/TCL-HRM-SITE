'use client';

import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { ceilTo3Decimals } from '@/utils/numberFormatter';
import { contractApi } from '../../../utils/constructionApi';
import {
  buildContractUpdatePayload,
  contractEditSchema,
} from '../config/form.config';

const EditContractModal = ({
  show = false,
  onHide = () => {},
  record = null,
  onSubmit,
  onSuccess,
  submitting = false,
}) => {
  const form = useForm({
    resolver: zodResolver(contractEditSchema),
    defaultValues: {
      project: '',
      title: '',
      client_name: '',
      client_ref: '',
      contract_type: 'item_rate',
      contract_value: '',
      currency: '',
      cost_center: '',
      retention_pct: '',
      retention_cap_pct: '',
      mobilization_advance_pct: '',
      advance_recovery_pct: '',
      defect_liability_days: '',
      start_date: '',
      completion_date: '',
      has_escalation: false,
      escalation_formula: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { isSubmitting },
  } = form;

  const hasEscalation = Boolean(useWatch({ control, name: 'has_escalation' }));
  const modalCompanyId = show ? record?.company || '' : '';

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show || !record?.id) {
      initializedKeyRef.current = null;
      return;
    }
    const key = `edit:${record.id}:${record.updated_at || ''}`;
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;

    reset({
      project: record.project_code || record.project || '',
      title: record.title || '',
      client_name: record.client_name || '',
      client_ref: record.client_ref || '',
      contract_type: record.contract_type || 'item_rate',
      contract_value:
        record.contract_value != null
          ? ceilTo3Decimals(record.contract_value).toFixed(3)
          : '',
      currency: record.currency ? String(record.currency) : '',
      cost_center: record.cost_center ? String(record.cost_center) : '',
      retention_pct:
        record.retention_pct != null
          ? ceilTo3Decimals(record.retention_pct).toFixed(3)
          : '',
      retention_cap_pct:
        record.retention_cap_pct != null
          ? ceilTo3Decimals(record.retention_cap_pct).toFixed(3)
          : '',
      mobilization_advance_pct:
        record.mobilization_advance_pct != null
          ? ceilTo3Decimals(record.mobilization_advance_pct).toFixed(3)
          : '',
      advance_recovery_pct:
        record.advance_recovery_pct != null
          ? ceilTo3Decimals(record.advance_recovery_pct).toFixed(3)
          : '',
      defect_liability_days:
        record.defect_liability_days != null
          ? String(record.defect_liability_days)
          : '',
      start_date: record.start_date || '',
      completion_date: record.completion_date || '',
      has_escalation: Boolean(record.has_escalation),
      escalation_formula:
        typeof record.escalation_formula === 'object' && record.escalation_formula
          ? record.escalation_formula.formula ||
            JSON.stringify(record.escalation_formula)
          : record.escalation_formula || '',
    });
  }, [show, record, reset]);

  const handleValidSubmit = async (vals) => {
    const payload = buildContractUpdatePayload(vals);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      await contractApi.update(record.id, payload);
      showToast('Contract updated successfully.', 'success');
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to update contract.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit Contract — ${record?.contract_no || ''}`}
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Save Changes"
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={4}>
          <RHFTextInput name="title" label="Title" required />
        </Col>
        <Col md={4}>
          <RHFDropdown
            name="project"
            type="construction_contract_project"
            label="Project"
            utilsApi={contractApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="project"
            responseKey="projects"
            searchParam="project_search"
            pageParam="projects_page"
            valueKey="project_code"
            labelKey={(item) => `${item.project_name} (${item.project_code})`}
            placeholder="Select project"
            showIcon={false}
            required
          />
        </Col>
        <Col md={4}>
          <RHFDropdown
            name="contract_type"
            type="construction_contract_type"
            label="Contract Type"
            utilsApi={contractApi.getUtils}
            isStatic
            responseKey="contract_typer_choice"
            valueKey="id"
            labelKey="name"
            placeholder="Select contract type"
            showIcon={false}
            required
          />
        </Col>

        <Col md={4}>
          <RHFTextInput name="client_name" label="Client Name" />
        </Col>
        <Col md={4}>
          <RHFTextInput name="client_ref" label="Client Ref" />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="contract_value"
            label="Contract Value"
            required
            step="0.001"
          />
        </Col>

        <Col md={4}>
          <RHFDropdown
            name="currency"
            type="construction_contract_currency"
            label="Currency"
            utilsApi={contractApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="currency"
            responseKey="currency"
            searchParam="currency_search"
            pageParam="currency_page"
            valueKey="id"
            labelKey="name"
            placeholder="Select currency"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFDropdown
            name="cost_center"
            type="construction_contract_cost_center"
            label="Cost Center"
            utilsApi={contractApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="cost_center"
            responseKey="cost_center"
            searchParam="cost_center_search"
            pageParam="cost_center_page"
            valueKey="id"
            labelKey="cost_center_name"
            placeholder="Select cost center"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="defect_liability_days" label="DLP (days)" step="1" />
        </Col>

        <Col md={3}>
          <RHFDatePicker name="start_date" label="Start Date" />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="completion_date" label="Completion Date" />
        </Col>
        <Col md={3}>
          <RHFNumberInput name="retention_pct" label="Retention %" step="0.01" />
        </Col>
        <Col md={3}>
          <RHFNumberInput
            name="retention_cap_pct"
            label="Retention Cap %"
            step="0.01"
          />
        </Col>

        <Col md={3}>
          <RHFNumberInput
            name="mobilization_advance_pct"
            label="Mobilization Advance %"
            step="0.01"
          />
        </Col>
        <Col md={3}>
          <RHFNumberInput
            name="advance_recovery_pct"
            label="Advance Recovery %"
            step="0.01"
          />
        </Col>
        <Col md={6} className="d-flex align-items-end pb-1">
          <RHFSwitch
            name="has_escalation"
            label="Has price escalation"
            description="Enable contractual price escalation formula."
          />
        </Col>

        {hasEscalation && (
          <Col md={12}>
            <RHFTextInput
              name="escalation_formula"
              label="Escalation Formula"
              placeholder="e.g. 0.4*(M1/M0)+0.6"
            />
          </Col>
        )}
      </Row>
    </CrudModal>
  );
};

export default EditContractModal;
