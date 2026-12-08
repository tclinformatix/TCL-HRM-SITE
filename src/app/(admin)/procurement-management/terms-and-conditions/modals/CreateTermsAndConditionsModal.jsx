'use client';

import React, { useCallback, useEffect, useMemo } from 'react';
import { Col, Form, Row, Spinner } from 'react-bootstrap';
import { Controller, useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import { CrudModal, RHFCompanyField, RHFSwitch, RHFTextInput, zodResolver } from '@/core';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import {
  fetchAllTermsSuppliers,
  termsAndConditionsApi,
} from '../utils/termsAndConditionsApi';
import {
  TERMS_AND_CONDITIONS_SCHEMA,
  TERMS_DEFAULTS,
  getTermsFormValues,
  toTermsPayload,
} from '../config/form.config';

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

const QUILL_MODULES = {
  toolbar: [
    [{ header: [1, 2, false] }],
    ['bold', 'italic', 'underline', 'strike', 'blockquote'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link', 'clean'],
  ],
};

export function CreateTermsAndConditionsModal({
  show = false,
  onHide,
  onSubmit,
  company,
  companyId: initialCompanyId,
  record = null,
  form: externalForm,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const propCompanyId =
    company ||
    initialCompanyId ||
    record?.company_id ||
    (typeof record?.company === 'object' ? record?.company?.id : record?.company) ||
    '';

  const internalForm = useForm({
    resolver: zodResolver(TERMS_AND_CONDITIONS_SCHEMA),
    defaultValues: { ...TERMS_DEFAULTS, _company: String(propCompanyId || '') },
  });

  const form = externalForm || internalForm;
  const { control, reset, watch, setValue, formState: { errors } } = form;
  const watchedCompany = watch('_company') || '';
  const resolvedCompanyId = propCompanyId || watchedCompany || '';
  const selectedSupplierIds = (watch('for_supplier') || []).map(String);

  useEffect(() => {
    if (!show) return;
    reset({
      ...(isEdit ? getTermsFormValues(record) : { ...TERMS_DEFAULTS }),
      _company: String(propCompanyId || ''),
    });
  }, [show, isEdit, record, propCompanyId, reset]);

  const { data: suppliers = [], isLoading: loadingSuppliers } = useQuery({
    queryKey: ['terms-and-conditions', 'suppliers', resolvedCompanyId],
    queryFn: () => fetchAllTermsSuppliers(resolvedCompanyId),
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 60 * 1000,
  });

  const supplierItems = useMemo(
    () =>
      (suppliers || []).map((sup) => ({
        id: String(sup.id),
        name: sup.supplier_name,
        subtitle: sup.supplier_code ? `Code: ${sup.supplier_code}` : 'Supplier',
      })),
    [suppliers]
  );

  const toggleSupplier = useCallback(
    (supplierId) => {
      const sId = String(supplierId);
      const next = selectedSupplierIds.includes(sId)
        ? selectedSupplierIds.filter((id) => id !== sId)
        : [...selectedSupplierIds, sId];
      setValue('for_supplier', next, { shouldDirty: true, shouldValidate: true });
    },
    [selectedSupplierIds, setValue]
  );

  const handleSelectAllSuppliers = useCallback(
    (ids, select) => {
      const strIds = ids.map(String);
      const next = select
        ? Array.from(new Set([...selectedSupplierIds, ...strIds]))
        : selectedSupplierIds.filter((id) => !strIds.includes(id));
      setValue('for_supplier', next, { shouldDirty: true, shouldValidate: true });
    },
    [selectedSupplierIds, setValue]
  );

  const handleFormSubmit = useCallback(
    async (values) => {
      const payload = toTermsPayload(values, resolvedCompanyId);
      return onSubmit?.(payload, form);
    },
    [resolvedCompanyId, onSubmit, form]
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Terms & Conditions' : 'Create Terms & Conditions'}
      icon="solar:document-text-broken"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Template'}
      guideId={guideId}
    >
      <Row className="g-3">
        {!isEdit && !propCompanyId && (
          <RHFCompanyField
            name="_company"
            col={12}
            utilsApi={termsAndConditionsApi.getUtils}
            resetFieldsOnChange={['for_supplier']}
            required
            disabled={submitting}
          />
        )}
        <Col md={12}>
          <RHFTextInput
            name="title"
            label="Title"
            required
            placeholder="e.g. Standard Purchase Terms"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <Form.Group>
            <Form.Label className="fw-semibold">
              Terms &amp; Conditions Text <span className="text-danger">*</span>
            </Form.Label>
            <Controller
              name="terms_and_conditions"
              control={control}
              render={({ field }) => (
                <div
                  className={`quill-editor-wrapper bg-white rounded border ${
                    errors?.terms_and_conditions ? 'border-danger' : ''
                  }`}
                >
                  <ReactQuill
                    theme="snow"
                    value={field.value || ''}
                    onChange={field.onChange}
                    modules={QUILL_MODULES}
                    placeholder="All purchase orders are subject to the following terms and conditions..."
                    readOnly={submitting}
                  />
                </div>
              )}
            />
            {errors?.terms_and_conditions && (
              <div className="text-danger small mt-1">
                {errors.terms_and_conditions.message}
              </div>
            )}
          </Form.Group>
        </Col>

        <Col md={8}>
          {loadingSuppliers ? (
            <div className="text-center py-3">
              <Spinner size="sm" className="me-2" />
              <span className="text-muted fs-12">Loading suppliers...</span>
            </div>
          ) : (
            <SearchableCheckboxList
              items={supplierItems}
              selectedIds={selectedSupplierIds}
              onToggle={toggleSupplier}
              onSelectAll={handleSelectAllSuppliers}
              placeholder="Search suppliers by name or code..."
              disabled={submitting}
              label={isEdit ? 'Assigned Suppliers' : 'Select Suppliers'}
              required={false}
              emptyText="No suppliers found for this company"
              labelText={`Selected: ${selectedSupplierIds.length} supplier${selectedSupplierIds.length !== 1 ? 's' : ''}`}
              showIdBadge={false}
            />
          )}
        </Col>

        <Col md={12}>
          <RHFSwitch
            name="is_active"
            label="Active Status"
            disabled={submitting}
          />
        </Col>
      </Row>

      <style jsx global>{`
        .quill-editor-wrapper .ql-toolbar {
          border: none;
          border-bottom: 1px solid #dee2e6;
        }
        .quill-editor-wrapper .ql-container {
          border: none;
        }
        .quill-editor-wrapper .ql-editor {
          min-height: 180px;
          max-height: 320px;
          font-size: 13px;
        }
      `}</style>
    </CrudModal>
  );
}

export default CreateTermsAndConditionsModal;
