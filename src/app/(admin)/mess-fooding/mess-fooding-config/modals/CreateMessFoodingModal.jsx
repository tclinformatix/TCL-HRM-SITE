'use client';

import React, { useMemo, useEffect, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  CrudModal,
  RHFCompanyFilter,
  RHFDropdown,
  showToast,
} from '@/core';
import { messFoodingApi } from '../utils/messFoodingApi';
import { messFoodingSchema } from '../schemas/messFoodingSchema';
import { MESS_FOODING_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';

export default function CreateMessFoodingModal({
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
  const [activeCompany, setActiveCompany] = useState(
    companyId || preselectedCompany || ''
  );

  useEffect(() => {
    if (companyId || preselectedCompany) {
      setActiveCompany(companyId || preselectedCompany);
    }
  }, [companyId, preselectedCompany]);

  const defaultValues = useMemo(
    () => ({
      company: activeCompany ? String(activeCompany) : '',
      location: '',
    }),
    [activeCompany]
  );

  const form = useForm({
    resolver: zodResolver(messFoodingSchema),
    defaultValues,
  });

  const { reset, setError } = form;

  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      reset({
        company: activeCompany ? String(activeCompany) : '',
        location: '',
      });
    }
  }, [show, reset, activeCompany]);

  // Mutation
  const mutation = useMutation({
    mutationFn: (payload) => messFoodingApi.create(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [MESS_FOODING_CONFIG.queryKey] });
      showToast('Mess fooding configuration created successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to create mess fooding record.', 'danger');
      }
    },
  });

  const handleSubmit = async (values) => {
    const payload = {
      company: Number(activeCompany || values.company),
      location: Number(values.location),
    };

    if (typeof parentOnSubmit === 'function') {
      return parentOnSubmit(payload);
    }
    await mutation.mutateAsync(payload);
  };

  const isSubmitting = parentSubmitting || mutation.isPending;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Mess Fooding Config"
      icon="solar:tuning-square-2-broken"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Create Config"
      submitIcon="solar:add-circle-broken"
    >
      <Row className="g-3">
        {/* Company Selector */}
        <Col md={12}>
          <RHFCompanyFilter
            options={companies}
            value={activeCompany}
            onSelectCompany={(val) => {
              setActiveCompany(val);
              form.setValue('company', val ? String(val) : '');
              form.setValue('location', '');
            }}
          />
        </Col>

        {/* Location Dropdown */}
        <Col md={12}>
          <RHFDropdown
            name="location"
            type="location"
            label="Location"
            companyId={activeCompany}
            utilsApi={messFoodingApi.getUtils}
            required
            autoFetch
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
