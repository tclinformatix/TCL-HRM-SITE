'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  CrudModal,
  RHFCompanyFilter,
  RHFDropdown,
  showToast,
} from '@/core';
import { messFoodingApi } from '../utils/messFoodingApi';
import { editMessFoodingSchema } from '../schemas/messFoodingSchema';
import { MESS_FOODING_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';

export default function EditMessFoodingModal({
  show,
  onHide,
  record,
  onSubmit: parentOnSubmit,
  companies = [],
  companyId,
  preselectedCompany,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const recordId = record?.pk || record?.id;

  // Fetch full details if row does not contain company/location foreign keys
  const { data: detailData, isLoading: loadingDetail } = useQuery({
    queryKey: [MESS_FOODING_CONFIG.queryKey, 'details', recordId],
    queryFn: () => messFoodingApi.getById(recordId),
    enabled: Boolean(show && recordId),
  });

  const activeCompany = useMemo(() => {
    return (
      detailData?.company_information?.id ||
      detailData?.company ||
      record?.company_information?.id ||
      record?.company ||
      companyId ||
      preselectedCompany ||
      ''
    );
  }, [detailData, record, companyId, preselectedCompany]);

  const activeLocation = useMemo(() => {
    return (
      detailData?.location_information?.id ||
      detailData?.location ||
      record?.location_information?.id ||
      record?.location ||
      ''
    );
  }, [detailData, record]);

  const initialLocationOption = useMemo(() => {
    const locInfo = detailData?.location_information || record?.location_information;
    if (locInfo) {
      return {
        value: String(locInfo.id),
        label: locInfo.location_code
          ? `${locInfo.location_code} - ${locInfo.name}`
          : locInfo.name,
      };
    }
    if (record?.location_name && activeLocation) {
      return {
        value: String(activeLocation),
        label: record.location_name,
      };
    }
    return null;
  }, [detailData, record, activeLocation]);

  const resolvedCompanyOptions = useMemo(() => {
    const list = [...companies];
    const compName =
      detailData?.company_information?.name || record?.company_name || '';
    if (activeCompany && !list.some((c) => String(c.id) === String(activeCompany))) {
      list.push({
        id: activeCompany,
        name: compName || `Company ${activeCompany}`,
      });
    }
    return list;
  }, [companies, activeCompany, detailData, record]);

  const form = useForm({
    resolver: zodResolver(editMessFoodingSchema),
    defaultValues: {
      company: activeCompany ? String(activeCompany) : '',
      location: activeLocation ? String(activeLocation) : '',
    },
  });

  const { reset, setError } = form;

  // Sync form when record/detail changes or modal opens
  useEffect(() => {
    if (show && (record || detailData)) {
      reset({
        company: activeCompany ? String(activeCompany) : '',
        location: activeLocation ? String(activeLocation) : '',
      });
    }
  }, [show, record, detailData, activeCompany, activeLocation, reset]);

  // Mutation
  const mutation = useMutation({
    mutationFn: (payload) => messFoodingApi.update(recordId, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [MESS_FOODING_CONFIG.queryKey] });
      queryClient.invalidateQueries({
        queryKey: [MESS_FOODING_CONFIG.queryKey, 'details', recordId],
      });
      showToast('Mess fooding configuration updated successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to update mess fooding record.', 'danger');
      }
    },
  });

  const handleSubmit = async (values) => {
    const payload = {
      company: Number(activeCompany || values.company),
      location: Number(values.location),
    };

    if (typeof parentOnSubmit === 'function') {
      return parentOnSubmit(recordId, payload);
    }
    await mutation.mutateAsync(payload);
  };

  const isSubmitting = parentSubmitting || mutation.isPending;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Mess Fooding Config"
      icon="solar:pen-2-broken"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      loading={loadingDetail}
      loadingMessage="Loading configuration..."
      submitDisabled={loadingDetail || !activeCompany}
      submitLabel="Save Changes"
      submitIcon="solar:check-circle-broken"
    >
      <Row className="g-3">
        {/* Company Context (Disabled in edit) */}
        <Col md={12}>
          <RHFCompanyFilter
            options={resolvedCompanyOptions}
            value={activeCompany}
            disabled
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
            initialOption={initialLocationOption}
            required
            autoFetch
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
