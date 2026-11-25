'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';

import {
  CrudModal,
  RHFDropdown,
  RHFTextInput,
  RHFDatePicker,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { guideAnchor } from '@/guidance/anchor';
import {
  companyGroupApi,
  getCountryOptions,
  getCityOptions,
} from '../utils/companyGroupApi';
import { companyGroupSchema } from '../config/form.config';
import BrandAssetUploadGrid from '../components/BrandAssetUploadGrid';

const COUNTRY_OPTIONS = getCountryOptions();

export default function CreateCompanyGroupModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
}) {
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

  const { reset, watch, setValue } = form;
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

  const handleSubmit = (values) => {
    onSubmit?.(values);
  };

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
      submitting={submitting}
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
            label="Official Website"
            placeholder="e.g. https://apexholdings.com"
          />
        </Col>

        <Col md={6} {...guideAnchor('company-group.create.field.founded_date')}>
          <RHFDatePicker
            name="founded_date"
            label="Founded Date"
          />
        </Col>

        <Col md={6} {...guideAnchor('company-group.create.field.headquarters_country')}>
          <RHFDropdown
            name="headquarters_country"
            label="Headquarters Country"
            placeholder="Select Country"
            options={COUNTRY_OPTIONS}
            onValueChange={handleCountryChange}
          />
        </Col>

        <Col md={6} {...guideAnchor('company-group.create.field.headquarters_city')}>
          <RHFDropdown
            name="headquarters_city"
            label="Headquarters City"
            placeholder={watchedCountry ? 'Select City' : 'Select country first'}
            options={cityOptions}
            disabled={!watchedCountry}
          />
        </Col>

        <Col md={12} {...guideAnchor('company-group.create.field.description')}>
          <RHFTextarea
            name="description"
            label="Group Description"
            rows={3}
            placeholder="Enter group vision, overview, or context..."
          />
        </Col>

        {/* Brand Assets Upload Grid */}
        <Col md={12} {...guideAnchor('company-group.create.field.brand_assets')}>
          <BrandAssetUploadGrid
            guidePrefix="company-group.create"
            previews={previews}
            onFileChange={handleAssetFileChange}
            onRemoveFile={handleAssetRemoveFile}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
