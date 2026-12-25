'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFTextarea,
  handleFormError,
  showToast,
  todayDhaka,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import { wipApi } from '../../../../utils/wipApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const createReliefSchema = z.object({
  project: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, 'Project is required.'),
  contract: optStr,
  trigger: optStr.transform((v) => v || 'manual'),
  relief_date: optStr,
  narration: optStr,
});

const CreateReliefModal = ({ show = false, onHide = () => {}, project = '', onSaved }) => {
  const { companyId } = useWorkspaceScope();

  const form = useForm({
    resolver: zodResolver(createReliefSchema),
    defaultValues: {
      project: project || '',
      contract: '',
      trigger: 'manual',
      relief_date: todayDhaka(),
      narration: '',
    },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const modalCompanyId = show ? companyId : '';

  const initializedRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initializedRef.current = false;
      return;
    }
    if (initializedRef.current) return;
    initializedRef.current = true;
    reset({
      project: project || '',
      contract: '',
      trigger: 'manual',
      relief_date: todayDhaka(),
      narration: '',
    });
  }, [show, project, reset]);

  const onValidSubmit = async (data) => {
    try {
      const created = await wipApi.createRelief({
        project: data.project,
        contract: data.contract || null,
        trigger: data.trigger || 'manual',
        relief_date: data.relief_date || null,
        narration: data.narration || '',
      });
      showToast('Relief document created (draft).', 'success');
      onSaved?.((created?.data || created)?.id);
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to create relief.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="New WIP Relief"
      form={form}
      onSubmit={onValidSubmit}
      submitting={isSubmitting}
      submitLabel="Create"
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFDropdown
            name="project"
            type="construction_relief_project"
            label="Project"
            utilsApi={wipApi.wipReliefUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="project"
            valueKey="project_code"
            labelKey={(item) => `${item.project_name} (${item.project_code})`}
            placeholder="Select project"
            showIcon={false}
            required
          />
        </Col>
        <Col md={12}>
          <RHFDropdown
            name="contract"
            type="construction_relief_contract"
            label="Contract"
            utilsApi={wipApi.wipReliefUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="contract"
            responseKey="contract"
            valueKey="id"
            labelKey={(c) => `${c.contract_no} — ${c.title}`}
            placeholder="No contract (optional)"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="trigger"
            type="construction_relief_trigger"
            label="Trigger"
            utilsApi={wipApi.wipReliefUtils}
            isStatic
            responseKey="trigger_choice"
            valueKey="id"
            labelKey="name"
            placeholder="Select Trigger"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="relief_date" label="Relief Date" />
        </Col>
        <Col md={12}>
          <RHFTextarea name="narration" label="Narration" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default CreateReliefModal;
