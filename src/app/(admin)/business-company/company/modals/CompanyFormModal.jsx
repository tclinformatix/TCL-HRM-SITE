'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Row, Col, Tab, Tabs } from 'react-bootstrap';
import { useForm, Controller } from 'react-hook-form';
import {
  CrudModal,
  RHFTextInput,
  RHFTextarea,
  RHFDropdown,
  RHFDatePicker,
  RHFSwitch,
  zodResolver,
  subAnchor,
  useDropdownSource,
  showToast,
} from '@/core';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import RHFCityField from '@/components/business-company/RHFCityField';
import {
  SharedBrandAssetUploadGrid,
  COMPANY_BRAND_ASSET_SPECS,
} from '@/components/business-company/BrandAssets';

import { companyApi, getCountryOptions } from '../utils/companyApi';
import {
  companySchema,
  editCompanySchema,
  buildCompanyPayload,
} from '../schemas/companySchema';

const COUNTRY_OPTIONS = getCountryOptions();
const ASSET_KEYS = COMPANY_BRAND_ASSET_SPECS.map((s) => s.key);
const GENERAL_FIELDS = new Set(['name', 'company_type', 'status', 'company_group']);
const CONTACT_FIELDS = new Set(['email', 'website', 'phone', 'country', 'city']);

export default function CompanyFormModal({
  show,
  onHide,
  onSubmit,
  record = null,
  isEdit = Boolean(record),
  submitting = false,
  guideId,
}) {
  const [activeTab, setActiveTab] = useState('general');
  const [previews, setPreviews] = useState({});

  const schema = isEdit ? editCompanySchema : companySchema;

  const { options: industryRawOptions } = useDropdownSource('industry', {
    utilsApi: companyApi.getUtils,
    enabled: show,
  });

  const industryItems = useMemo(
    () => (industryRawOptions || []).map((ind) => ({ id: ind.value, name: ind.label })),
    [industryRawOptions]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      legal_name: '',
      trading_name: '',
      short_name: '',
      employee_id_prefix: '',
      company_type: '',
      registration_number: '',
      tax_id: '',
      company_group: '',
      is_parent_company: false,
      status: 'ACTIVE',
      founded_date: '',
      industries: [],
      email: '',
      phone: '',
      website: '',
      address_line1: '',
      address_line2: '',
      country: '',
      city: '',
      state_province: '',
      postal_code: '',
      tag_line: '',
      description: '',
      mission_statement: '',
      vision_statement: '',
      logo: null,
      big_logo: null,
      small_logo: null,
      monochrome_logo: null,
      favicon: null,
    },
  });

  const { reset, setValue, control } = form;

  useEffect(() => {
    if (!show) return;
    setActiveTab('general');

    if (isEdit && record) {
      const indIds = Array.isArray(record.industries)
        ? record.industries.map((item) => (typeof item === 'object' ? Number(item.id) : Number(item)))
        : [];

      reset({
        name: record.name || '',
        legal_name: record.legal_name || '',
        trading_name: record.trading_name || '',
        short_name: record.short_name || '',
        employee_id_prefix: record.employee_id_prefix || '',
        company_type: record.company_type || '',
        registration_number: record.registration_number || '',
        tax_id: record.tax_id || '',
        company_group: record.company_group ? String(record.company_group) : '',
        is_parent_company: Boolean(record.is_parent_company),
        status: record.status || 'ACTIVE',
        founded_date: record.founded_date || '',
        industries: indIds,
        email: record.email || '',
        phone: record.phone || '',
        website: record.website || '',
        address_line1: record.address_line1 || '',
        address_line2: record.address_line2 || '',
        country: record.country || '',
        city: record.city || '',
        state_province: record.state_province || '',
        postal_code: record.postal_code || '',
        tag_line: record.tag_line || '',
        description: record.description || '',
        mission_statement: record.mission_statement || '',
        vision_statement: record.vision_statement || '',
        logo: null,
        big_logo: null,
        small_logo: null,
        monochrome_logo: null,
        favicon: null,
      });

      setPreviews(
        Object.fromEntries(
          COMPANY_BRAND_ASSET_SPECS.map((spec) => [
            spec.key,
            record[spec.urlKey] || record[spec.key] || '',
          ])
        )
      );
    } else {
      reset({
        name: '',
        legal_name: '',
        trading_name: '',
        short_name: '',
        employee_id_prefix: '',
        company_type: '',
        registration_number: '',
        tax_id: '',
        company_group: '',
        is_parent_company: false,
        status: 'ACTIVE',
        founded_date: '',
        industries: [],
        email: '',
        phone: '',
        website: '',
        address_line1: '',
        address_line2: '',
        country: '',
        city: '',
        state_province: '',
        postal_code: '',
        tag_line: '',
        description: '',
        mission_statement: '',
        vision_statement: '',
        logo: null,
        big_logo: null,
        small_logo: null,
        monochrome_logo: null,
        favicon: null,
      });
      setPreviews(Object.fromEntries(ASSET_KEYS.map((k) => [k, ''])));
    }
  }, [show, isEdit, record, reset]);

  const handleAssetFileChange = (field, file) => {
    setValue(field, file, { shouldDirty: true });
    const url = URL.createObjectURL(file);
    setPreviews((prev) => {
      if (prev[field]?.startsWith('blob:')) URL.revokeObjectURL(prev[field]);
      return { ...prev, [field]: url };
    });
  };

  const handleAssetRemoveFile = (field) => {
    setValue(field, null, { shouldDirty: true });
    setPreviews((prev) => {
      if (prev[field]?.startsWith('blob:')) URL.revokeObjectURL(prev[field]);
      return { ...prev, [field]: '' };
    });
  };

  const handleValidSubmit = (values) => {
    const payload = buildCompanyPayload(values);
    onSubmit(payload, form);
  };

  const handleInvalidSubmit = (errs) => {
    const firstKey = Object.keys(errs || {})[0];
    if (firstKey) {
      if (GENERAL_FIELDS.has(firstKey)) setActiveTab('general');
      else if (CONTACT_FIELDS.has(firstKey)) setActiveTab('contact');
      else setActiveTab('statements');
    }
    showToast('Please fix the highlighted validation errors before submitting.', 'warning');
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit Company: ${record?.name || ''}` : 'Create Company'}
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      onInvalid={handleInvalidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Company'}
      guideId={guideId}
    >
      <Tabs
        activeKey={activeTab}
        onSelect={(k) => setActiveTab(k || 'general')}
        className="mb-3 nav-tabs-custom"
      >
        <Tab
          eventKey="general"
          title={<span {...subAnchor(guideId, 'tab.general')}>General &amp; Legal</span>}
        >
          <Row className="g-3">
            <Col md={6} {...subAnchor(guideId, 'field.name')}>
              <RHFTextInput
                name="name"
                label="Company Name"
                placeholder="e.g. Tanvir Constructions Limited"
                maxLength={200}
                required
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.legal_name')}>
              <RHFTextInput
                name="legal_name"
                label="Legal Name"
                placeholder="Official registered entity name"
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.trading_name')}>
              <RHFTextInput
                name="trading_name"
                label="Trading Name"
                placeholder="Doing business as"
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.short_name')}>
              <RHFTextInput
                name="short_name"
                label="Short Name"
                placeholder="e.g. TCL"
                className="font-monospace"
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.employee_id_prefix')}>
              <RHFTextInput
                name="employee_id_prefix"
                label="Employee ID Prefix"
                placeholder="e.g. TCL-"
                className="font-monospace"
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.company_type')}>
              <RHFDropdown
                name="company_type"
                label="Company Type"
                type="company_type"
                utilsApi={companyApi.getUtils}
                placeholder="Select Company Type"
                required
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.company_group')}>
              <RHFDropdown
                name="company_group"
                label="Company Group"
                type="company_group"
                utilsApi={companyApi.getUtils}
                placeholder="Select Company Group (Optional)"
                isClearable
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.status')}>
              <RHFDropdown
                name="status"
                label="Status"
                type="status"
                utilsApi={companyApi.getUtils}
                placeholder="Select Status"
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.registration_number')}>
              <RHFTextInput
                name="registration_number"
                label="Registration Number"
                placeholder="Company registration no."
                className="font-monospace"
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.tax_id')}>
              <RHFTextInput
                name="tax_id"
                label="Tax ID / TIN / BIN"
                placeholder="Tax identification number"
                className="font-monospace"
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.founded_date')}>
              <RHFDatePicker
                name="founded_date"
                label="Founded Date"
                placeholder="Select Founded Date"
              />
            </Col>

            <Col md={12} {...subAnchor(guideId, 'field.is_parent_company')}>
              <RHFSwitch
                name="is_parent_company"
                label="Is Parent / Holding Company"
                helperText="Flag whether this entity serves as the principal parent organization."
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.industries')}>
              <Controller
                name="industries"
                control={control}
                render={({ field }) => {
                  const selectedIds = Array.isArray(field.value)
                    ? field.value.map(String)
                    : [];
                  return (
                    <SearchableCheckboxList
                      label="Associated Industries"
                      items={industryItems}
                      selectedIds={selectedIds}
                      onToggle={(id) => {
                        const numId = Number(id);
                        const curr = Array.isArray(field.value) ? field.value.map(Number) : [];
                        field.onChange(
                          curr.includes(numId)
                            ? curr.filter((x) => x !== numId)
                            : [...curr, numId]
                        );
                      }}
                      onSelectAll={(ids, select) => {
                        const nums = ids.map(Number);
                        const curr = Array.isArray(field.value) ? field.value.map(Number) : [];
                        field.onChange(
                          select
                            ? Array.from(new Set([...curr, ...nums]))
                            : curr.filter((x) => !nums.includes(x))
                        );
                      }}
                      placeholder="Search industries..."
                      emptyText="No industries available."
                      showIdBadge={false}
                      dropdown={true}
                      disabled={submitting}
                    />
                  );
                }}
              />
            </Col>
          </Row>
        </Tab>

        <Tab
          eventKey="contact"
          title={<span {...subAnchor(guideId, 'tab.contact')}>Contact &amp; Location</span>}
        >
          <Row className="g-3">
            <Col md={4} {...subAnchor(guideId, 'field.email')}>
              <RHFTextInput
                name="email"
                label="Official Email"
                type="email"
                placeholder="e.g. info@company.com"
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.phone')}>
              <RHFTextInput
                name="phone"
                label="Official Phone"
                type="tel"
                placeholder="e.g. +880 1700-000000"
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.website')}>
              <RHFTextInput
                name="website"
                label="Official Website"
                placeholder="e.g. https://company.com"
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.address_line1')}>
              <RHFTextInput
                name="address_line1"
                label="Address Line 1"
                placeholder="Street address, building name"
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.address_line2')}>
              <RHFTextInput
                name="address_line2"
                label="Address Line 2 (Optional)"
                placeholder="Suite, floor, industrial park"
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.country')}>
              <RHFDropdown
                name="country"
                label="Country"
                options={COUNTRY_OPTIONS}
                placeholder="Select Country"
                isClearable
                onValueChange={() => setValue('city', '')}
              />
            </Col>

            <Col md={4} {...subAnchor(guideId, 'field.city')}>
              <RHFCityField name="city" countryFieldName="country" />
            </Col>

            <Col md={2} {...subAnchor(guideId, 'field.state_province')}>
              <RHFTextInput
                name="state_province"
                label="State / Province"
                placeholder="e.g. Dhaka"
              />
            </Col>

            <Col md={2} {...subAnchor(guideId, 'field.postal_code')}>
              <RHFTextInput
                name="postal_code"
                label="Postal Code"
                placeholder="e.g. 1212"
                className="font-monospace"
              />
            </Col>
          </Row>
        </Tab>

        <Tab
          eventKey="statements"
          title={<span {...subAnchor(guideId, 'tab.statements')}>Statements &amp; Narrative</span>}
        >
          <Row className="g-3">
            <Col md={12} {...subAnchor(guideId, 'field.tag_line')}>
              <RHFTextInput
                name="tag_line"
                label="Tagline"
                placeholder="Corporate motto or slogan"
              />
            </Col>

            <Col md={12} {...subAnchor(guideId, 'field.description')}>
              <RHFTextarea
                name="description"
                label="Company Description"
                rows={3}
                placeholder="Overview of company operations, industry focus, and history..."
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.mission_statement')}>
              <RHFTextarea
                name="mission_statement"
                label="Mission Statement"
                rows={4}
                placeholder="Our organization's core purpose and operational philosophy..."
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.vision_statement')}>
              <RHFTextarea
                name="vision_statement"
                label="Vision Statement"
                rows={4}
                placeholder="Our future goals and long-term aspirations..."
              />
            </Col>
          </Row>
        </Tab>

        <Tab
          eventKey="brand"
          title={<span {...subAnchor(guideId, 'tab.brand')}>Brand Assets</span>}
        >
          <div {...subAnchor(guideId, 'field.brand_assets')}>
            <SharedBrandAssetUploadGrid
              specs={COMPANY_BRAND_ASSET_SPECS}
              previews={previews}
              onFileChange={handleAssetFileChange}
              onRemoveFile={handleAssetRemoveFile}
            />
          </div>
        </Tab>
      </Tabs>
    </CrudModal>
  );
}
