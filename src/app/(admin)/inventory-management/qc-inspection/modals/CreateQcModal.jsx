'use client';

import { useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFCompanyField, RHFDropdown, zodResolver } from '@/core';
import { qcApi } from '../utils/qcApi';
import { QC_CREATE_SCHEMA } from '../config/form.config';

export function CreateQcModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  grnOptions = [],
  submitting = false,
  initialGrnId = '',
  guideId,
}) {
  const defaultValues = useMemo(
    () => ({
      company: companyId || '',
      grn_id: initialGrnId ? String(initialGrnId) : '',
    }),
    [companyId, initialGrnId]
  );

  const form = useForm({
    resolver: zodResolver(QC_CREATE_SCHEMA),
    defaultValues,
  });

  const watchedCompany = form.watch('company');
  const effectiveCompanyId = watchedCompany || companyId || '';

  useEffect(() => {
    if (show) {
      form.reset(defaultValues);
    }
  }, [show, defaultValues, form]);

  const handleFormSubmit = async (values) => {
    const arg = effectiveCompanyId ? { grn_id: values.grn_id } : values.grn_id;
    await onSubmit(arg, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title="Create QC Inspection"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Create Inspection"
      guideId={guideId}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          col={12}
          utilsApi={qcApi.getUtils}
          resetFieldsOnChange={['grn_id']}
          disabled={submitting}
        />

        <Col xs={12}>
          <RHFDropdown
            name="grn_id"
            type="erp_inv_qc_grn"
            utilsApi={qcApi.getUtils}
            companyId={effectiveCompanyId}
            options={!effectiveCompanyId && grnOptions.length > 0 ? grnOptions : null}
            label="Goods Receipt Note (GRN)"
            required
            placeholder="Select GRN"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default CreateQcModal;
