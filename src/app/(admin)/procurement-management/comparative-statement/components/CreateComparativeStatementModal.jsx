'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFDropdown,
  RHFTextarea,
  handleFormError,
  showToast,
  useCompanySolver,
  zodResolver,
} from '@/core';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import {
  comparativeStatementApi,
  fetchCsQuotationsForRfq,
} from '../utils/comparativeStatementApi';
import {
  CREATE_CS_DEFAULTS,
  CREATE_CS_SCHEMA,
  toCreateCsPayload,
} from '../config/form.config';

export function CreateComparativeStatementModal({
  show = false,
  onHide = () => {},
  company,
  companyId: propCompanyId = '',
  companies: propCompanies,
  onSubmit,
  onSuccess = () => {},
  form: externalForm,
  submitting: propSubmitting = false,
  guideId,
}) {
  const fixedCompanyId = propCompanyId || company || '';
  const [localSubmitting, setLocalSubmitting] = useState(false);
  const submitting = Boolean(propSubmitting || localSubmitting);

  const internalForm = useForm({
    resolver: zodResolver(CREATE_CS_SCHEMA),
    defaultValues: { ...CREATE_CS_DEFAULTS, company: fixedCompanyId },
  });
  const form = externalForm || internalForm;
  const {
    reset,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const {
    companies,
    loading: companiesLoading,
    companyId: solvedCompanyId,
  } = useCompanySolver({
    utilsApi: () => comparativeStatementApi.getUtils({ static: 'true' }),
    companies: propCompanies,
    companyId: fixedCompanyId,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: show,
  });

  const watchedCompany = watch('company') || '';
  const companyId = watchedCompany || fixedCompanyId || solvedCompanyId || '';
  const rfqId = watch('rfq_id') || '';
  const selectedQuotationIds = (watch('compared_quotation_ids') || []).map(
    String
  );

  useEffect(() => {
    if (!show) return;
    reset({
      ...CREATE_CS_DEFAULTS,
      company: fixedCompanyId || form.getValues('company') || '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, reset]);

  const { data: supplierQuotations = [], isFetching: loadingQuotations } =
    useQuery({
      queryKey: ['comparative-statement', 'quotations', companyId, rfqId],
      queryFn: () => fetchCsQuotationsForRfq(companyId, rfqId),
      enabled: Boolean(show && companyId && rfqId),
      staleTime: 30 * 1000,
    });

  const quotationItems = useMemo(
    () =>
      supplierQuotations.map((sq) => ({
        id: String(sq.id),
        name: sq.supplier_name || '—',
        subtitle: '',
        badgeText: sq.quotation_no,
        badgeTitle: sq.quotation_no,
      })),
    [supplierQuotations]
  );

  const toggleQuotation = useCallback(
    (quotationId) => {
      const qId = String(quotationId);
      const next = selectedQuotationIds.includes(qId)
        ? selectedQuotationIds.filter((id) => id !== qId)
        : [...selectedQuotationIds, qId];
      setValue('compared_quotation_ids', next, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [selectedQuotationIds, setValue]
  );

  const handleSelectAllQuotations = useCallback(
    (ids, select) => {
      const strIds = ids.map(String);
      const next = select
        ? Array.from(new Set([...selectedQuotationIds, ...strIds]))
        : selectedQuotationIds.filter((id) => !strIds.includes(id));
      setValue('compared_quotation_ids', next, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [selectedQuotationIds, setValue]
  );

  const handleFormSubmit = useCallback(
    async (values) => {
      if (!companyId) {
        showToast('Company selection is required.', 'danger');
        return;
      }
      const payload = toCreateCsPayload(values);
      if (typeof onSubmit === 'function') {
        return onSubmit({ ...payload, __companyId: companyId }, form);
      }

      setLocalSubmitting(true);
      try {
        const res = await comparativeStatementApi.create(payload);
        showToast(
          res?.message || 'Comparative Statement created successfully!',
          'success'
        );
        onSuccess(res?.data || res);
        onHide();
        return res;
      } catch (err) {
        handleFormError(err, form, 'Failed to create Comparative Statement.');
        throw err;
      } finally {
        setLocalSubmitting(false);
      }
    },
    [companyId, onSubmit, form, onSuccess, onHide]
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={
        <span className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-add-broken" />
          Create Comparative Statement (CS)
        </span>
      }
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitDisabled={!rfqId}
      submitLabel="Create Statement"
      guideId={guideId}
    >
      <Row className="g-3">
        {!fixedCompanyId && (
          <Col md={12}>
            <RHFCompanyField
              name="company"
              label="Company"
              companies={companies}
              loading={companiesLoading}
              required
              disabled={submitting}
              onCompanyChange={() => {
                setValue('rfq_id', '');
                setValue('compared_quotation_ids', []);
              }}
            />
          </Col>
        )}

        <Col md={12}>
          <RHFDropdown
            name="rfq_id"
            type="erp_proc_cs_rfq"
            companyId={companyId}
            utilsApi={comparativeStatementApi}
            label="Select RFQ"
            placeholder="Select Request For Quotation (RFQ)..."
            required
            disabled={submitting || !companyId}
            onValueChange={() =>
              setValue('compared_quotation_ids', [], { shouldValidate: true })
            }
          />
        </Col>

        {rfqId && (
          <Col md={6}>
            {loadingQuotations ? (
              <div className="text-center py-4">
                <Spinner size="sm" className="text-primary mb-2" />
                <div className="text-muted fs-12">Loading quotations...</div>
              </div>
            ) : (
              <SearchableCheckboxList
                items={quotationItems}
                selectedIds={selectedQuotationIds}
                onToggle={toggleQuotation}
                onSelectAll={handleSelectAllQuotations}
                placeholder="Search quotations..."
                disabled={submitting}
                label="Supplier Quotations to Compare"
                required
                emptyText="No quotations found for the selected RFQ"
                labelText={`Selected: ${selectedQuotationIds.length} quotation${
                  selectedQuotationIds.length !== 1 ? 's' : ''
                }`}
                showIdBadge={false}
              />
            )}
            {errors?.compared_quotation_ids && (
              <div className="text-danger small mt-1">
                {errors.compared_quotation_ids.message}
              </div>
            )}
          </Col>
        )}

        <Col md={12}>
          <RHFTextarea
            name="recommendation_notes"
            label="Recommendation Notes"
            rows={3}
            placeholder="Enter recommendation notes..."
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default CreateComparativeStatementModal;
