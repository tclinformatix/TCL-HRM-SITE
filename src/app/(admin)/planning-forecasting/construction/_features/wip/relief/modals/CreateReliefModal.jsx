'use client';

import { useEffect, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFTextarea,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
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
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const { options, fetchers, hasMoreMap, nextUrlMap } = useDependencyDropdowns(
    wipApi.wipReliefUtils,
    {
      company: {
        value: show ? companyId : '',
        queryParamKey: 'company_id',
      },
      project: {
        dependsOn: 'company',
        apiKey: 'project',
        queryParamKey: 'project_code',
        valueKey: 'project_code',
        labelKey: (item) => `${item.project_name} (${item.project_code})`,
      },
      contract: {
        dependsOn: 'company',
        apiKey: 'contract',
        responseKey: 'contract',
        valueKey: 'id',
        labelKey: (c) => `${c.contract_no} — ${c.title}`,
      },
      trigger: {
        dependsOn: 'company',
        apiKey: 'static',
        responseKey: 'trigger_choice',
        valueKey: 'id',
        labelKey: 'name',
      },
    },
    { syncUrl: false }
  );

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
          <Form.Label>
            Project <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            name="project"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.project || []}
                fetchOptions={fetchers.project}
                hasMore={hasMoreMap.project}
                nextUrl={nextUrlMap.project}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select project"
                showIcon={false}
                valueKey="value"
                labelKey="label"
                isInvalid={Boolean(errors.project)}
              />
            )}
          />
          {errors.project?.message && (
            <div className="invalid-feedback d-block">{errors.project.message}</div>
          )}
        </Col>
        <Col md={12}>
          <Form.Label>Contract</Form.Label>
          <Controller
            name="contract"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.contract || []}
                fetchOptions={fetchers.contract}
                hasMore={hasMoreMap.contract}
                nextUrl={nextUrlMap.contract}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="No contract (optional)"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label>Trigger</Form.Label>
          <Controller
            name="trigger"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.trigger || []}
                value={field.value || 'manual'}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select Trigger"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            )}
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
