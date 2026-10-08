'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import CrudModal from '@/components/crud/CrudModal';
import { RHFTextInput, RHFNumberInput, RHFTextarea } from '@/components/form/rhf';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { terminationPolicyApi } from '../utils/terminationPolicyApi';
import { terminationPolicySchema } from '../schemas/terminationPolicySchema';
import { TERMINATION_POLICY_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

export default function CreateTerminationPolicyModal({
  show,
  onHide,
  onSubmit: parentOnSubmit,
  companies = [],
  companyId,
  preselectedCompany,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const activeCompany = companyId || preselectedCompany;

  const defaultValues = useMemo(
    () => ({
      company: activeCompany ? Number(activeCompany) : '',
      notice_period_name: '',
      notice_period_days: 30,
      description: '',
    }),
    [activeCompany]
  );

  const form = useForm({
    resolver: zodResolver(terminationPolicySchema),
    defaultValues,
  });

  const { watch, setValue, reset, setError } = form;
  const watchedCompany = watch('company');

  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, reset, defaultValues]);

  const mutation = useMutation({
    mutationFn: (payload) => terminationPolicyApi.create(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [TERMINATION_POLICY_CONFIG.queryKey] });
      showToast('Termination policy created successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to create termination policy.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    const payload = {
      company: Number(values.company || activeCompany),
      notice_period_name: values.notice_period_name.trim(),
      notice_period_days: Number(values.notice_period_days),
      description: values.description?.trim() || null,
    };

    if (typeof parentOnSubmit === 'function') {
      parentOnSubmit(payload);
    } else {
      mutation.mutate(payload);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Termination Policy"
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Create Policy"
      submitIcon="solar:add-circle-broken"
    >
      <Row className="g-3">
        {/* Company Selector */}
        {companies.length > 0 && (
          <Col xs={12}>
            <CompanyFilter
              options={companies}
              value={watchedCompany}
              onChange={(e) => setValue('company', Number(e.target.value), { shouldValidate: true })}
              valueKey="id"
              labelKey="name"
              label="Company"
              placeholder="Select Company"
            />
          </Col>
        )}

        {/* Notice Period Name */}
        <Col xs={12}>
          <RHFTextInput
            name="notice_period_name"
            label="Notice Period Name"
            placeholder="e.g. Standard Notice Period"
            required
          />
        </Col>

        {/* Notice Period (Days) */}
        <Col xs={12}>
          <RHFNumberInput
            name="notice_period_days"
            label="Notice Period (Days)"
            placeholder="e.g. 30"
            min={0}
            max={365}
            required
          />
        </Col>

        {/* Description */}
        <Col xs={12}>
          <RHFTextarea
            name="description"
            label="Description (Optional)"
            placeholder="Add policy conditions, terms, or guidelines..."
            rows={3}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
