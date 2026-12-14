'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextInput,
  RHFTextarea,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import { strategicGoalApi } from '../../../utils/structureApi';

export const strategicGoalSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().optional().default(''),
  target_metric: z.string().optional().default(''),
  target_value: z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default(''),
  unit: z.string().optional().default(''),
  target_date: z.string().optional().default(''),
  status: z.string().default('active'),
  portfolio: z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default(''),
});

const EMPTY = {
  title: '',
  description: '',
  target_metric: '',
  target_value: '',
  unit: '',
  target_date: '',
  status: 'active',
  portfolio: '',
};

const GoalsModal = ({ show, onHide, record = null, onSuccess = () => {} }) => {
  const isEdit = Boolean(record);
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(strategicGoalSchema),
    defaultValues: EMPTY,
  });

  const { reset } = form;

  const {
    status: statusData = {},
    initLoading: utilsLoading,
    fetchPortfolios,
  } = useModuleUtils(
    strategicGoalApi.utils,
    {
      status: {
        default: {},
        deps: [show, 'static'],
      },
      portfolios: {
        default: {},
        deps: [show, companyId],
        paginated: true,
        singularKey: 'portfolio',
        searchParam: 'portfolio_search',
      },
    },
    {
      skipMount: true,
      companyId,
      useParamsObject: true,
    }
  );

  const statusOptions = useOpt(statusData);

  useEffect(() => {
    if (!show) return;
    reset({
      title: record?.title || '',
      description: record?.description || '',
      target_metric: record?.target_metric || '',
      target_value: record?.target_value ?? '',
      unit: record?.unit || '',
      target_date: record?.target_date || '',
      status: record?.status || 'active',
      portfolio: record?.portfolio ? String(record.portfolio) : '',
    });
  }, [show, record, reset]);

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      const hasTargetValue =
        values.target_value !== '' &&
        values.target_value !== null &&
        values.target_value !== undefined;
      const body = {
        title: values.title.trim(),
        description: values.description?.trim() || null,
        target_metric: values.target_metric || null,
        target_value: hasTargetValue ? Number(values.target_value) : null,
        unit: values.unit || null,
        target_date: values.target_date || null,
        status: values.status,
        portfolio: values.portfolio || null,
      };
      const res = isEdit
        ? await strategicGoalApi.update(record.id, body)
        : await strategicGoalApi.create({
            company: companyId,
            ...body,
          });
      showToast(`Strategic Goal ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess(res?.data || res);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to save strategic goal.',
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
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Strategic Goal'}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:target-broken" className="fs-20" />
          {isEdit ? 'Edit Strategic Goal' : 'Create Strategic Goal'}
        </span>
      }
    >
      <Row className="g-3">
        <Col md={8}>
          <RHFTextInput
            name="title"
            label="Title"
            placeholder="e.g. PF-SEED Margin Protection"
            autoFocus
            required
          />
        </Col>

        <Col md={4}>
          <RHFSearchableDropdown
            name="status"
            label="Status"
            options={statusOptions}
            showIcon={false}
            hidePlaceholderOption
            disabled={utilsLoading}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={3}
            placeholder="Provide details about the strategic goal, scope, and objectives..."
          />
        </Col>

        <Col md={6}>
          <RHFTextInput
            name="target_metric"
            label="Target Metric"
            placeholder="e.g. Gross margin %, Sales growth"
          />
        </Col>

        <Col md={3}>
          <RHFNumberInput
            name="target_value"
            label="Target Value"
            step="any"
            placeholder="e.g. 12"
          />
        </Col>

        <Col md={3}>
          <RHFTextInput name="unit" label="Unit" placeholder="e.g. %, USD, Qty" />
        </Col>

        <Col md={6}>
          <RHFDatePicker name="target_date" label="Target Date" />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="portfolio"
            label="Portfolio"
            fetchOptions={fetchPortfolios}
            initialLabel={
              record?.portfolio_name ||
              (record?.portfolio ? `Portfolio (ID: ${record.portfolio})` : '')
            }
            placeholder="Select portfolio to associate (optional)"
            showIcon={false}
            valueKey="id"
            labelKey="{name} ({code})"
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default GoalsModal;
