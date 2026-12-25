'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  CrudModal,
  RHFDropdown,
  RHFTextInput,
  RHFDatePicker,
  RHFTextarea,
  showToast,
  applyServerErrors,
  zodResolver,
  guideAnchor,
} from '@/core';
import {
  companyGroupApi,
  getCountryOptions,
  getCityOptions,
} from '../utils/companyGroupApi';
import { editCompanyGroupSchema } from '../config/form.config';
import { COMPANY_GROUP_CONFIG } from '../config/module.config';
import BrandAssetUploadGrid from '../components/BrandAssetUploadGrid';

const COUNTRY_OPTIONS = getCountryOptions();

export default function EditCompanyGroupModal({
  show,
  onHide,
  record,
  onSubmit: parentOnSubmit,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();

  const [previews, setPreviews] = useState({
    logo: '',
    big_logo: '',
    small_logo: '',
    favicon: '',
  });

  const defaultValues = useMemo(
    () => ({
      name: record?.name || '',
      description: record?.description || '',
      website: record?.website || '',
      founded_date: record?.founded_date || '',
      headquarters_country: record?.headquarters_country || '',
      headquarters_city: record?.headquarters_city || '',
      logo: null,
      big_logo: null,
      small_logo: null,
      favicon: null,
    }),
    [record]
  );

  const form = useForm({
    resolver: zodResolver(editCompanyGroupSchema),
    defaultValues,
  });

  const { reset, setError, watch, setValue } = form;
  const watchedCountry = watch('headquarters_country');
  const watchedCity = watch('headquarters_city');

  useEffect(() => {
    if (show && record) {
      reset({
        name: record.name || '',
        description: record.description || '',
        website: record.website || '',
        founded_date: record.founded_date || '',
        headquarters_country: record.headquarters_country || '',
        headquarters_city: record.headquarters_city || '',
        logo: null,
        big_logo: null,
        small_logo: null,
        favicon: null,
      });
      setPreviews({
        logo: record.logo_url || record.logo || '',
        big_logo: record.big_logo_url || record.big_logo || '',
        small_logo: record.small_logo_url || record.small_logo || '',
        favicon: record.favicon_url || record.favicon || '',
      });
    }
  }, [show, record, reset]);

  const cityOptions = useMemo(() => {
    if (!watchedCountry) return [];
    const opts = getCityOptions(watchedCountry);
    if (
      watchedCity &&
      !opts.some((o) => o.value.toLowerCase() === watchedCity.toLowerCase())
    ) {
      return [{ value: watchedCity, label: watchedCity }, ...opts];
    }
    return opts;
  }, [watchedCountry, watchedCity]);

  const handleCountryChange = (newCountry) => {
    setValue('headquarters_country', newCountry);
    setValue('headquarters_city', '');
  };

  const handleAssetFileChange = (key, file) => {
    setValue(key, file);
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setPreviews((prev) => ({ ...prev, [key]: previewUrl }));
    }
  };

  const handleAssetRemoveFile = (key) => {
    setValue(key, null);
    setPreviews((prev) => ({ ...prev, [key]: '' }));
  };

  const mutation = useMutation({
    mutationFn: (values) => companyGroupApi.update(record?.id, values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [COMPANY_GROUP_CONFIG.queryKey] });
      const toastMsg =
        data?.detail || data?.message || data?.msg || 'Company group updated successfully.';
      showToast(toastMsg, 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to update company group.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    const payload = { ...values };
    ['logo', 'big_logo', 'small_logo', 'favicon'].forEach((key) => {
      if (payload[key] === null || payload[key] === undefined) {
        delete payload[key];
      }
    });

    if (typeof parentOnSubmit === 'function') {
      parentOnSubmit(record?.id, payload);
    } else {
      mutation.mutate(payload);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;

  return (
    <CrudModal
      guideId="company-group/detail.edit"
      show={show}
      onHide={onHide}
      title={`Edit Company Group: ${record?.name || ''}`}
      titleIcon="solar:buildings-3-broken"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Save Changes"
    >
      <Row className="g-3">
        <Col md={12} {...guideAnchor('company-group/detail.edit.field.name')}>
          <RHFTextInput
            name="name"
            label="Company Group Name"
            placeholder="e.g. Apex Holdings"
            required
          />
        </Col>

        <Col md={6} {...guideAnchor('company-group/detail.edit.field.website')}>
          <RHFTextInput
            name="website"
            label="Website"
            placeholder="e.g. https://example.com"
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            name="founded_date"
            label="Founded Date"
            placeholder="YYYY-MM-DD"
          />
        </Col>

        <Col md={6} {...guideAnchor('company-group/detail.edit.field.headquarters_country')}>
          <RHFDropdown
            name="headquarters_country"
            label="Headquarters Country"
            options={COUNTRY_OPTIONS}
            placeholder="Select Country"
            onValueChange={handleCountryChange}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="headquarters_city"
            label="Headquarters City"
            options={cityOptions}
            placeholder={watchedCountry ? 'Select or type City' : 'Select Country first'}
            disabled={!watchedCountry}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={3}
            placeholder="A short overview of the group..."
          />
        </Col>

        <Col md={12}>
          <div className="border rounded p-3 bg-body-tertiary">
            <h6 className="fs-13 fw-semibold text-body-emphasis mb-2">Brand &amp; Logo Assets</h6>
            <BrandAssetUploadGrid
              previews={previews}
              onFileChange={handleAssetFileChange}
              onRemoveFile={handleAssetRemoveFile}
            />
          </div>
        </Col>
      </Row>
    </CrudModal>
  );
}
