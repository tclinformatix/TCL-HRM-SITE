'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  formatDate,
  useCompanySolver,
  zodResolver,
} from '@/core';
import { toOpt } from '../utils/helper';
import { useCompanyFormData } from '../utils/useCompanyFormData';
import { voucherApi, voucherUtilsApi } from '../utils/voucherApi';

export const journalEntryHeaderSchema = z.object({
  company: z.string().min(1, 'Company is required'),
  journal: z.string().min(1, 'Voucher type is required'),
  date: z.string().min(1, 'Voucher date is required'),
  period: z.string().min(1, 'Period is required'),
  currency: z.string().min(1, 'Currency is required'),
  reference: z.string().optional().default(''),
  narration: z.string().optional().default(''),
  coa_entity_type: z.string().optional().default(''),
  coa_entity_id: z.string().optional().default(''),
  coa_entity_name: z.string().optional().default(''),
  reference_id: z.string().optional().default(''),
});

const EMPTY_DEFAULTS = {
  company: '',
  journal: '',
  date: '',
  period: '',
  currency: '',
  reference: '',
  narration: '',
  coa_entity_type: '',
  coa_entity_id: '',
  coa_entity_name: '',
  reference_id: '',
};

const JournalEntryModal = ({
  show,
  mode = 'create',
  entry = null,
  record = null,
  onHide,
  onSubmit,
  onSave,
  submitting = false,
  companies: propCompanies,
  selectedComp = '',
  defaultCompany = '',
  companiesLoading: propCompaniesLoading = false,
}) => {
  const activeRecord = record || entry;
  const resolvedMode = mode || (activeRecord ? 'edit' : 'create');
  const isEdit = resolvedMode === 'edit';
  const isView = resolvedMode === 'view';
  const isReadOnly = isView;

  const [nextCode, setNextCode] = useState('');

  const {
    journals,
    periods,
    currencies,
    coaConfig,
    loading: companyDataLoading,
    entityTypeIds,
    handleCoaConfigChange,
    load: loadCompanyData,
    reset: resetCompanyData,
  } = useCompanyFormData();

  const form = useForm({
    resolver: zodResolver(journalEntryHeaderSchema),
    defaultValues: EMPTY_DEFAULTS,
  });

  const { setValue, watch, reset } = form;
  const watchCompany = watch('company');
  const watchJournal = watch('journal');
  const watchDate = watch('date');
  const watchCoaEntityType = watch('coa_entity_type');

  const initialCompany = useMemo(() => {
    if ((isEdit || isView) && activeRecord?.company) {
      return String(activeRecord.company);
    }
    const fallback = defaultCompany || selectedComp;
    return fallback ? String(fallback) : '';
  }, [isEdit, isView, activeRecord?.company, defaultCompany, selectedComp]);

  const { companies, loading: solverCompaniesLoading } = useCompanySolver({
    utilsApi: () => voucherUtilsApi.getJournalUtils(),
    companies: propCompanies,
    companyId: initialCompany,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: show,
  });

  const companiesLoading = propCompaniesLoading || solverCompaniesLoading;

  // Initialize / reset RHF state when modal opens or switches record/mode
  useEffect(() => {
    if (!show) return;

    if ((isEdit || isView) && activeRecord) {
      reset({
        company: String(activeRecord.company || initialCompany || ''),
        journal: String(activeRecord.journal || ''),
        date: activeRecord.date || '',
        period: String(activeRecord.period || ''),
        currency: String(activeRecord.currency || ''),
        reference: activeRecord.reference || '',
        narration: activeRecord.narration || '',
        coa_entity_type: String(activeRecord.coa_entity_type || ''),
        coa_entity_id: String(activeRecord.coa_entity_id || ''),
        coa_entity_name: activeRecord.coa_entity_name || '',
        reference_id: activeRecord.reference_id || '',
      });
      if (activeRecord.coa_entity_type) {
        handleCoaConfigChange(activeRecord.coa_entity_type);
      }
    } else {
      reset({
        ...EMPTY_DEFAULTS,
        company: initialCompany,
        date: new Date().toLocaleDateString('en-CA'),
      });
      resetCompanyData();
    }
  }, [
    show,
    activeRecord,
    isEdit,
    isView,
    initialCompany,
    reset,
    resetCompanyData,
    handleCoaConfigChange,
  ]);

  // Load company-scoped journals, periods, currencies, and COA config
  useEffect(() => {
    if (!show) return;
    if (watchCompany) {
      loadCompanyData(watchCompany);
    } else {
      resetCompanyData();
    }
  }, [show, watchCompany, loadCompanyData, resetCompanyData]);

  // Auto-select period matching the chosen voucher date
  useEffect(() => {
    if (!show || isView) return;
    if (!watchDate || !watchCompany || periods.length === 0) return;

    const entryDate = new Date(watchDate);
    const matchingPeriod = periods.find((period) => {
      const startDate = new Date(period.start_date);
      const endDate = new Date(period.end_date);
      return entryDate >= startDate && entryDate <= endDate;
    });

    if (matchingPeriod?.id) {
      setValue('period', String(matchingPeriod.id), { shouldValidate: true });
    }
  }, [show, isView, watchDate, watchCompany, periods, setValue]);

  // Auto-set currency from selected voucher type's default_currency
  useEffect(() => {
    if (!show || isView) return;
    if (!watchJournal || journals.length === 0) return;

    const selectedJournal = journals.find(
      (j) => String(j.id) === String(watchJournal)
    );
    if (selectedJournal?.default_currency) {
      setValue('currency', String(selectedJournal.default_currency), {
        shouldValidate: true,
      });
    }
  }, [show, isView, watchJournal, journals, setValue]);

  // Preview next document number in create mode or show existing doc_no in edit/view
  useEffect(() => {
    if (!show) {
      setNextCode('');
      return;
    }
    if (resolvedMode !== 'create') {
      setNextCode(activeRecord?.doc_no || '');
      return;
    }
    if (!watchJournal || !watchDate) {
      setNextCode('');
      return;
    }

    let cancelled = false;
    const fetchNextCode = async () => {
      try {
        const next = await voucherApi.getNextVouCode(watchJournal, watchDate);
        if (!cancelled) {
          setNextCode(next || '');
        }
      } catch {
        if (!cancelled) setNextCode('');
      }
    };
    fetchNextCode();
    return () => {
      cancelled = true;
    };
  }, [show, resolvedMode, activeRecord?.doc_no, watchJournal, watchDate]);

  const journalOptions = useMemo(
    () => toOpt(journals, (j) => String(j.id), (j) => `${j.code} - ${j.name}`),
    [journals]
  );

  const periodOptions = useMemo(
    () =>
      toOpt(
        periods,
        (p) => String(p.id),
        (p) => `${p.name} (${formatDate(p.start_date)} - ${formatDate(p.end_date)})`
      ),
    [periods]
  );

  const currencyOptions = useMemo(
    () => toOpt(currencies, (c) => String(c.id), (c) => `${c.code} - ${c.name}`),
    [currencies]
  );

  const coaEntityTypeOptions = useMemo(
    () =>
      (coaConfig || []).map((opt) => ({
        value: String(opt.value),
        label: opt.label,
      })),
    [coaConfig]
  );

  const coaEntityInstanceOptions = useMemo(
    () =>
      (entityTypeIds || []).map((opt) => ({
        value: String(opt.value),
        label: opt.label,
      })),
    [entityTypeIds]
  );

  const handleValidatedSubmit = async (values) => {
    if (isView) return;

    if (coaConfig) {
      let hasCoaError = false;
      if (!values.coa_entity_type) {
        form.setError('coa_entity_type', { message: 'Entity type is required' });
        hasCoaError = true;
      }
      if (!values.coa_entity_id) {
        form.setError('coa_entity_id', { message: 'Entity name is required' });
        hasCoaError = true;
      }
      if (!values.reference_id?.trim()) {
        form.setError('reference_id', { message: 'Reference ID is required' });
        hasCoaError = true;
      }
      if (hasCoaError) return;
    }

    const submitData = {
      company: values.company,
      journal: values.journal,
      date: values.date,
      period: values.period,
      currency: values.currency,
      reference: values.reference || '',
      narration: values.narration || '',
      reference_id: values.reference_id || '',
    };

    if (activeRecord?.external_id) {
      submitData.external_id = activeRecord.external_id;
    }

    if (coaConfig) {
      submitData.coa_entity_type = values.coa_entity_type;
      submitData.coa_entity_id = values.coa_entity_id;
      submitData.coa_entity_name = values.coa_entity_name || '';
    }

    const handler = onSubmit || onSave;
    if (typeof handler === 'function') {
      await handler(submitData, form);
    }
  };

  const titleContent = (
    <>
      <IconifyIcon
        icon={
          resolvedMode === 'create'
            ? 'solar:add-circle-broken'
            : resolvedMode === 'edit'
            ? 'solar:pen-2-broken'
            : 'solar:eye-broken'
        }
        className="me-1"
      />
      <span>
        {resolvedMode === 'create'
          ? 'Create Voucher'
          : resolvedMode === 'edit'
          ? 'Edit Voucher'
          : 'View Voucher'}
      </span>
      {nextCode && (
        <span className="badge bg-primary-subtle text-primary ms-2 fw-semibold">
          {nextCode}
        </span>
      )}
    </>
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={titleContent}
      size="lg"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      showSubmit={!isView}
      submitLabel={isEdit ? 'Save Changes' : 'Save Voucher'}
      cancelLabel={isView ? 'Close' : 'Cancel'}
      submitIcon="solar:diskette-broken"
      submitDisabled={submitting || companiesLoading || companyDataLoading}
    >
      {companiesLoading && (
        <div className="bg-info bg-opacity-10 text-info p-2 rounded mb-3 small d-flex align-items-center">
          <IconifyIcon icon="solar:refresh-broken" className="me-2 fs-16 animate-spin" />
          <span>Loading companies...</span>
        </div>
      )}

      {companyDataLoading && (
        <div className="bg-info bg-opacity-10 text-info p-2 rounded mb-3 small d-flex align-items-center">
          <IconifyIcon icon="solar:refresh-broken" className="me-2 fs-16 animate-spin" />
          <span>Loading company data...</span>
        </div>
      )}

      <Row className="g-3">
        <RHFCompanyField
          name="company"
          label="Company"
          utilsApi={() => voucherUtilsApi.getJournalUtils()}
          companies={companies}
          isEdit={isEdit || isView}
          record={activeRecord}
          autoHideIfSingle
          autoSelectSingle
          col={12}
          required
          disabled={isReadOnly || companiesLoading || isEdit}
          helperText={
            resolvedMode === 'create'
              ? 'Select a company to load journals, periods, and currencies'
              : undefined
          }
          onValueChange={(nextComp) => {
            if (String(nextComp || '') !== String(watchCompany || '')) {
              setValue('journal', '');
              setValue('period', '');
              setValue('currency', '');
              setValue('coa_entity_type', '');
              setValue('coa_entity_id', '');
              setValue('coa_entity_name', '');
              setValue('reference_id', '');
            }
          }}
        />

        <Col md={12}>
          <RHFSearchableDropdown
            name="journal"
            label="Voucher Type"
            options={journalOptions}
            placeholder={!watchCompany ? 'Select company first' : 'Select Voucher Type'}
            disabled={isReadOnly || !watchCompany || companyDataLoading || isEdit}
            showIcon={false}
            required
          />
        </Col>

        <Col xs={12}>
          <div className="bg-primary bg-opacity-10 text-primary p-2 rounded small d-flex align-items-center">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-16 flex-shrink-0" />
            <span>
              Voucher date must be within the selected period. The voucher number is issued in its month.
            </span>
          </div>
        </Col>

        <Col md={6}>
          <RHFDatePicker
            name="date"
            label="Voucher Date"
            disabled={isReadOnly}
            required
          />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="period"
            label="Period"
            options={periodOptions}
            placeholder={!watchCompany ? 'Select company first' : 'Select Period'}
            disabled={isReadOnly || !watchCompany || companyDataLoading}
            showIcon={false}
            required
          />
        </Col>

        <Col md={12}>
          <RHFSearchableDropdown
            name="currency"
            label="Currency"
            options={currencyOptions}
            placeholder={!watchCompany ? 'Select company first' : 'Select Currency'}
            disabled
            showIcon={false}
            helperText="Auto-set from journal"
            required
          />
        </Col>

        <Col md={12}>
          <RHFTextInput
            name="reference"
            label="Reference"
            placeholder="e.g., INV-2024-001"
            disabled={isReadOnly}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="narration"
            label="Narration"
            rows={3}
            placeholder="Enter description or notes for this entry..."
            disabled={isReadOnly}
          />
        </Col>
      </Row>

      {coaConfig && (
        <>
          <hr />
          <h6 className="mb-3">
            <IconifyIcon icon="solar:layers-broken" className="me-2" />
            Chart of Accounts Context
          </h6>
          <div className="bg-info bg-opacity-10 text-info p-2 rounded mb-3 small d-flex align-items-center">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-16 flex-shrink-0" />
            <span>
              This company uses multiple COA structure. Please provide COA context information.
            </span>
          </div>

          <Row className="g-3">
            <Col md={4}>
              <RHFSearchableDropdown
                name="coa_entity_type"
                label="Entity Type"
                options={coaEntityTypeOptions}
                placeholder={activeRecord?.coa_entity_type || 'Select entity type'}
                disabled={isReadOnly}
                showIcon={false}
                required
                onChange={(val) => {
                  setValue('coa_entity_id', '');
                  setValue('coa_entity_name', '');
                  handleCoaConfigChange(val);
                }}
              />
            </Col>

            <Col md={4}>
              <RHFSearchableDropdown
                name="coa_entity_id"
                label="Entity Name"
                options={coaEntityInstanceOptions}
                placeholder={
                  watchCoaEntityType ? 'Select entity name' : 'First select an entity type'
                }
                disabled={isReadOnly || !watchCoaEntityType}
                showIcon={false}
                required
                onChange={(_val, opt) => {
                  setValue('coa_entity_name', opt?.label || '');
                }}
              />
            </Col>

            <Col md={4}>
              <RHFTextInput
                name="reference_id"
                label="Reference ID"
                placeholder="Reference identifier"
                disabled={isReadOnly}
                required
              />
            </Col>
          </Row>
        </>
      )}

      {isView && activeRecord && (
        <>
          <hr />
          <h6 className="mb-3">Entry Status</h6>
          <Row>
            <Col md={6}>
              <p className="mb-2">
                <strong>Document Number:</strong> {activeRecord.doc_no || 'Not assigned yet'}
              </p>
              <p className="mb-2">
                <strong>Status:</strong>{' '}
                <span
                  className={`badge bg-${
                    activeRecord.status === 'DRAFT'
                      ? 'secondary'
                      : activeRecord.status === 'POSTED'
                      ? 'success'
                      : 'danger'
                  }`}
                >
                  {activeRecord.status}
                </span>
              </p>
            </Col>
            {activeRecord.reversal_of && (
              <Col md={6}>
                <div className="bg-warning bg-opacity-10 text-warning p-2 rounded mb-0 small">
                  <strong>Reversal of:</strong> {activeRecord.reversal_of}
                </div>
              </Col>
            )}
          </Row>
        </>
      )}
    </CrudModal>
  );
};

export default JournalEntryModal;
