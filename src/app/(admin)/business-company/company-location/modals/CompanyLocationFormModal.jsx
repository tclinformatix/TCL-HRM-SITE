'use client';

import React, { useEffect, useState } from 'react';
import { Row, Col, Tab, Tabs } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  RHFNumberInput,
  RHFDatePicker,
  RHFSwitch,
  zodResolver,
  subAnchor,
  showToast,
} from '@/core';
import RHFCityField from '@/components/business-company/RHFCityField';

import { companyLocationApi, getCountryOptions } from '../utils/companyLocationApi';
import {
  companyLocationSchema,
  editCompanyLocationSchema,
  buildCompanyLocationPayload,
} from '../schemas/companyLocationSchema';

const COUNTRY_OPTIONS = getCountryOptions();
const GENERAL_FIELDS = new Set([
  'company',
  'name',
  'short_name',
  'location_type',
  'location_id_prefix',
  'opening_date',
  'is_active',
]);

export default function CompanyLocationFormModal({
  show,
  onHide,
  onSubmit,
  record = null,
  isEdit = Boolean(record),
  defaultCompany = '',
  submitting = false,
  guideId,
}) {
  const [activeTab, setActiveTab] = useState('general');
  const schema = isEdit ? editCompanyLocationSchema : companyLocationSchema;

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      company: '',
      name: '',
      short_name: '',
      location_type: 'HQ',
      location_id_prefix: '',
      opening_date: '',
      is_active: true,
      country: '',
      city: '',
      address_line1: '',
      address_line2: '',
      state_province: '',
      postal_code: '',
      phone: '',
      email: '',
    },
  });

  const { reset, setValue } = form;

  useEffect(() => {
    if (!show) return;
    setActiveTab('general');

    if (isEdit && record) {
      reset({
        company: record.company ? String(record.company) : '',
        name: record.name || '',
        short_name: record.short_name || '',
        location_type: record.location_type || 'HQ',
        location_id_prefix:
          record.location_id_prefix !== undefined && record.location_id_prefix !== null
            ? String(record.location_id_prefix)
            : '',
        opening_date: record.opening_date || '',
        is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
        country: record.country || '',
        city: record.city || '',
        address_line1: record.address_line1 || '',
        address_line2: record.address_line2 || '',
        state_province: record.state_province || '',
        postal_code: record.postal_code || '',
        phone: record.phone || '',
        email: record.email || '',
      });
    } else {
      reset({
        company: defaultCompany ? String(defaultCompany) : '',
        name: '',
        short_name: '',
        location_type: 'HQ',
        location_id_prefix: '',
        opening_date: '',
        is_active: true,
        country: '',
        city: '',
        address_line1: '',
        address_line2: '',
        state_province: '',
        postal_code: '',
        phone: '',
        email: '',
      });
    }
  }, [show, isEdit, record, defaultCompany, reset]);

  const handleValidSubmit = (values) => {
    const payload = buildCompanyLocationPayload(values);
    onSubmit(payload, form);
  };

  const handleInvalidSubmit = (errs) => {
    const firstKey = Object.keys(errs || {})[0];
    if (firstKey) {
      setActiveTab(GENERAL_FIELDS.has(firstKey) ? 'general' : 'address');
    }
    showToast('Please fix the highlighted validation errors before submitting.', 'warning');
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit Location: ${record?.name || ''}` : 'Create Company Location'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      onInvalid={handleInvalidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Location'}
      guideId={guideId}
    >
      <Tabs
        activeKey={activeTab}
        onSelect={(k) => setActiveTab(k || 'general')}
        className="mb-3 nav-tabs-custom"
      >
        <Tab
          eventKey="general"
          title={<span {...subAnchor(guideId, 'tab.general')}>General Information</span>}
        >
          <Row className="g-3">
            <Col md={12} {...subAnchor(guideId, 'field.company')}>
              <Row>
                <RHFCompanyField
                  name="company"
                  label="Affiliated Company"
                  utilsApi={companyLocationApi.getUtils}
                  isEdit={false}
                  required
                  colProps={{ md: 12 }}
                />
              </Row>
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.name')}>
              <RHFTextInput
                name="name"
                label="Location Name"
                placeholder="e.g. Corporate Headquarters, Site Office #4"
                maxLength={200}
                required
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.short_name')}>
              <RHFTextInput
                name="short_name"
                label="Short Name"
                placeholder="e.g. HQ-DHAKA, SITE-04"
                className="font-monospace"
                maxLength={50}
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.location_type')}>
              <RHFDropdown
                name="location_type"
                label="Location Type"
                type="location_type"
                utilsApi={companyLocationApi.getUtils}
                placeholder="Select Location Type"
                required
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.location_id_prefix')}>
              <RHFNumberInput
                name="location_id_prefix"
                label="Location ID Prefix"
                placeholder="e.g. 101, 1"
                min={1}
                step={1}
                integerOnly
                required
                helperText="Positive integer prefix for location employee IDs."
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.opening_date')}>
              <RHFDatePicker
                name="opening_date"
                label="Opening Date"
                placeholder="Select Opening Date"
              />
            </Col>

            <Col
              md={6}
              className="d-flex align-items-center pt-md-3"
              {...subAnchor(guideId, 'field.is_active')}
            >
              <RHFSwitch
                name="is_active"
                label="Active Location"
                helperText="Flag whether this location is operational."
              />
            </Col>
          </Row>
        </Tab>

        <Tab
          eventKey="address"
          title={<span {...subAnchor(guideId, 'tab.address')}>Address &amp; Contact</span>}
        >
          <Row className="g-3">
            <Col md={6} {...subAnchor(guideId, 'field.country')}>
              <RHFDropdown
                name="country"
                label="Country"
                options={COUNTRY_OPTIONS}
                placeholder="Select Country"
                required
                onValueChange={() => setValue('city', '')}
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.city')}>
              <RHFCityField name="city" countryFieldName="country" required />
            </Col>

            <Col md={12} {...subAnchor(guideId, 'field.address_line1')}>
              <RHFTextInput
                name="address_line1"
                label="Address Line 1"
                placeholder="Street address, building name, floor"
                required
              />
            </Col>

            <Col md={12} {...subAnchor(guideId, 'field.address_line2')}>
              <RHFTextInput
                name="address_line2"
                label="Address Line 2 (Optional)"
                placeholder="Suite, block, zone, landmark"
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.state_province')}>
              <RHFTextInput
                name="state_province"
                label="State / Province"
                placeholder="e.g. Dhaka Division, California"
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.postal_code')}>
              <RHFTextInput
                name="postal_code"
                label="Postal Code"
                placeholder="e.g. 1212"
                className="font-monospace"
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.phone')}>
              <RHFTextInput
                name="phone"
                label="Phone Number"
                type="tel"
                placeholder="e.g. +880 1700-000000"
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.email')}>
              <RHFTextInput
                name="email"
                label="Email Address"
                type="email"
                placeholder="e.g. dhaka@company.com"
              />
            </Col>
          </Row>
        </Tab>
      </Tabs>
    </CrudModal>
  );
}
