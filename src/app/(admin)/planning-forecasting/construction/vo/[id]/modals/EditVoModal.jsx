'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { ceilTo3Decimals } from '@/utils/numberFormatter';
import { variationOrderApi } from '../../../utils/constructionApi';
import {
  VO_TYPE_OPTIONS,
  buildVoUpdatePayload,
  voEditSchema,
} from '../config/form.config';

const EditVoModal = ({
  show = false,
  onHide = () => {},
  record = null,
  onSubmit,
  onSuccess,
  submitting = false,
}) => {
  const form = useForm({
    resolver: zodResolver(voEditSchema),
    defaultValues: {
      title: '',
      vo_type: 'addition',
      contract_value_impact: '',
      time_impact_days: '',
      scope_change_request: '',
      description: '',
      justification: '',
    },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const modalCompanyId = show ? record?.company || '' : '';
  const modalProjectCode = show ? record?.project || '' : '';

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
      title: record.title || '',
      vo_type: record.vo_type || 'addition',
      contract_value_impact:
        record.contract_value_impact != null
          ? ceilTo3Decimals(record.contract_value_impact).toFixed(3)
          : '',
      time_impact_days:
        record.time_impact_days != null ? String(record.time_impact_days) : '',
      scope_change_request: record.scope_change_request
        ? String(record.scope_change_request)
        : '',
      description: record.description || '',
      justification: record.justification || '',
    });
  }, [show, record, reset]);

  const handleValidSubmit = async (vals) => {
    const payload = buildVoUpdatePayload(vals, record?.contract);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      await variationOrderApi.update(record.id, payload);
      showToast('Variation order updated successfully.', 'success');
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to update variation order.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit Variation Order — ${record?.vo_no || ''}`}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Save Changes"
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFTextInput name="title" label="Title" required />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="vo_type"
            type="construction_vo_type"
            label="VO Type"
            options={VO_TYPE_OPTIONS}
            placeholder="Select VO Type"
            showIcon={false}
            required
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="contract_value_impact"
            label="Value Impact (signed)"
            step="0.001"
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="time_impact_days"
            label="Time Impact (days)"
            step="1"
          />
        </Col>
        <Col md={12}>
          <RHFDropdown
            name="scope_change_request"
            type="construction_vo_scope_cr"
            label="Scope Change Request"
            utilsApi={variationOrderApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany={false}
            apiKey="scope_change_request"
            dependencies={{ project_code: modalProjectCode }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey={(cr) => `${cr.cr_number} — ${cr.title}`}
            placeholder="Select scope CR (optional)"
            showIcon={false}
          />
        </Col>
        <Col md={12}>
          <RHFTextarea name="description" label="Description" rows={2} />
        </Col>
        <Col md={12}>
          <RHFTextarea name="justification" label="Justification" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default EditVoModal;
