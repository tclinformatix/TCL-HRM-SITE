'use client';

import React, { useMemo, useEffect, useRef } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';

import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  zodResolver,
} from '@/core';
import { messFoodingApi } from '../utils/messFoodingApi';
import { editMessFoodingSchema } from '../config/form.config';
import { MESS_FOODING_CONFIG } from '../config/module.config';

export default function EditMessFoodingModal({
  show,
  onHide,
  record = null,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const recordId = record?.pk ?? record?.id;

  // Fetch full details if row does not contain company/location foreign keys
  const { data: detailData, isLoading: loadingDetail } = useQuery({
    queryKey: [MESS_FOODING_CONFIG.queryKey, 'details', recordId],
    queryFn: () => messFoodingApi.getById(recordId),
    enabled: Boolean(show && recordId),
  });

  const activeCompany = useMemo(() => {
    return (
      detailData?.company_information?.id ??
      detailData?.company ??
      record?.company_information?.id ??
      record?.company ??
      ''
    );
  }, [detailData, record]);

  const activeLocation = useMemo(() => {
    return (
      detailData?.location_information?.id ??
      detailData?.location ??
      record?.location_information?.id ??
      record?.location ??
      ''
    );
  }, [detailData, record]);

  const initialLocationOption = useMemo(() => {
    const locInfo = detailData?.location_information ?? record?.location_information;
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

  const form = useForm({
    resolver: zodResolver(editMessFoodingSchema),
    defaultValues: {
      company: activeCompany ? String(activeCompany) : '',
      location: activeLocation ? String(activeLocation) : '',
    },
  });

  const { reset } = form;
  const lastSyncedRecordRef = useRef(null);

  // Sync form when modal opens or record changes (full reset) vs same-record detailData refresh (keep dirty edits)
  useEffect(() => {
    if (!show) {
      lastSyncedRecordRef.current = null;
      return;
    }

    if (record || detailData) {
      const currentKey = recordId !== undefined && recordId !== null ? String(recordId) : '__none__';
      const isNewSessionOrRecord = lastSyncedRecordRef.current !== currentKey;
      lastSyncedRecordRef.current = currentKey;

      reset(
        {
          company: activeCompany ? String(activeCompany) : '',
          location: activeLocation ? String(activeLocation) : '',
        },
        isNewSessionOrRecord ? undefined : { keepDirtyValues: true }
      );
    }
  }, [show, record, recordId, detailData, activeCompany, activeLocation, reset]);

  const handleSubmit = (values) => {
    const payload = {
      company: values.company ?? (activeCompany ? Number(activeCompany) : undefined),
      location: values.location,
    };

    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Mess Fooding Config"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      loading={loadingDetail}
      loadingMessage="Loading configuration..."
      submitDisabled={loadingDetail || !activeCompany}
      submitLabel="Save Changes"
      submitIcon="solar:check-circle-broken"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Company Context (handled via RHFCompanyField in edit mode) */}
        <RHFCompanyField
          name="company"
          record={detailData || record}
          isEdit={true}
          utilsApi={messFoodingApi.getUtils}
        />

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
