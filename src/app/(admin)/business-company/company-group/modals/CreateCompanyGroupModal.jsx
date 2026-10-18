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
} from '@/core';
import { guideAnchor } from '@/guidance/anchor';
import {
  companyGroupApi,
  getCountryOptions,
  getCityOptions,
} from '../utils/companyGroupApi';
import { companyGroupSchema } from '../schemas/companyGroupSchema';
import { COMPANY_GROUP_CONFIG } from '../config/module.config';
import BrandAssetUploadGrid from '../components/BrandAssetUploadGrid';

const COUNTRY_OPTIONS = getCountryOptions();

export default function CreateCompanyGroupModal({
  show,
  onHide,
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
      name: '',
      description: '',
      website: '',
      founded_date: '',
      headquarters_country: '',
      headquarters_city: '',
      logo: null,
      big_logo: null,
      small_logo: null,
      favicon: null,
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(companyGroupSchema),
    defaultValues,
  });

  const { reset, setError, watch, setValue } = form;
  const watchedCountry = watch('headquarters_country');
  const watchedCity = watch('headquarters_city');

  useEffect(() => {
    if (show) {
      reset(defaultValues);
      setPreviews({
        logo: '',
        big_logo: '',
        small_logo: '',
        favicon: '',
      });
    }
  }, [show, reset, defaultValues]);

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
    mutationFn: (values) => companyGroupApi.create(values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [COMPANY_GROUP_CONFIG.queryKey] });
      const toastMsg =
        data?.detail || data?.message || data?.msg || 'Company group created successfully.';
      showToast(toastMsg, 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to create company group.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    if (typeof parentOnSubmit === 'function') {
      parentOnSubmit(values);
    } else {
      mutation.mutate(values);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;

  return (
    <CrudModal
      guideId="company-group.create"
      show={show}
      onHide={onHide}
      title="Create Company Group"
      titleIcon="solar:buildings-3-broken"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Create Company Group"
    >
      <Row className="g-3">
        <Col md={12} {...guideAnchor('company-group.create.field.name')}>
          <RHFTextInput
            name="name"
            label="Company Group Name"
            placeholder="e.g. Apex Holdings"
            required
          />
        </Col>

        <Col md={6} {...guideAnchor('company-group.create.field.website')}>
          <RHFTextInput
            name="website"
            label="Website"
            placeholder="e.g. https://example.com"
          />
        </Col>

        <Col md={6} {...guideAnchor('company-group.create.field.founded_date')}>
          <RHFDatePicker
            name="founded_date"
            label="Founded Date"
            placeholder="YYYY-MM-DD"
          />
        </Col>

        <Col md={6} {...guideAnchor('company-group.create.field.headquarters_country')}>
          <RHFDropdown
            name="headquarters_country"
            label="Headquarters Country"
            options={COUNTRY_OPTIONS}
            placeholder="Select Country"
            onValueChange={handleCountryChange}
          />
        </Col>

        <Col md={6} {...guideAnchor('company-group.create.field.headquarters_city')}>
          <RHFDropdown
            name="headquarters_city"
            label="Headquarters City"
            options={cityOptions}
            placeholder={watchedCountry ? 'Select or type City' : 'Select Country first'}
            disabled={!watchedCountry}
          />
        </Col>

        <Col md={12} {...guideAnchor('company-group.create.field.description')}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={3}
            placeholder="A short overview of the group..."
          />
        </Col>

        <Col md={12} {...guideAnchor('company-group.create.field.brand_assets')}>
          <div className="border rounded p-3 bg-light bg-opacity-25">
            <h6 className="fs-13 fw-semibold text-dark mb-2">Brand & Logo Assets</h6>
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
