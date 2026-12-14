'use client';

import { useEffect, useState } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { glReconciliationApi } from '../utils/glReconciliationApi';
import {
  GL_RECONCILIATION_CREATE_SCHEMA,
  getCreateReconDefaultValues,
} from '../config/form.config';

export function CreateReconciliationModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const [selectedPeriodRaw, setSelectedPeriodRaw] = useState(null);

  const form = useForm({
    resolver: zodResolver(GL_RECONCILIATION_CREATE_SCHEMA),
    defaultValues: getCreateReconDefaultValues(),
  });

  const { reset, setValue, watch } = form;
  const selectedCompanyId = watch('company_id');

  useEffect(() => {
    if (show) {
      reset(getCreateReconDefaultValues());
      setSelectedPeriodRaw(null);
    }
  }, [show, reset]);

  const handleFormSubmit = async (values) => {
    const payload = {
      company_id: values.company_id,
      period_id: values.period_id,
      as_of_date: values.as_of_date || null,
      remarks: values.remarks?.trim() || null,
    };
    await onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title="Open Inventory GL Reconciliation"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Open & Run"
      submittingLabel="Running…"
      guideId={guideId}
    >
      <Alert variant="soft-info" className="border-0 fs-12 d-flex gap-2">
        <IconifyIcon icon="solar:info-circle-bold" className="fs-16 flex-shrink-0 mt-1" />
        <span>
          Both sides are rebuilt as at the cut-off date, so this reconciliation keeps reporting the
          same position no matter when it is re-opened. It explains the gap and links to the
          documents that fix it — it never posts a balancing entry.
        </span>
      </Alert>

      <Row className="g-3">
        <RHFCompanyField
          name="company_id"
          utilsApi={glReconciliationApi.getUtils}
          resetFieldsOnChange={['period_id', 'as_of_date']}
          onValueChange={() => setSelectedPeriodRaw(null)}
        />

        <Col md={12}>
          <RHFDropdown
            name="period_id"
            type="erp_inv_gl_period"
            utilsApi={glReconciliationApi.getUtils}
            companyId={selectedCompanyId}
            label="Fiscal Period"
            required
            disabled={!selectedCompanyId}
            placeholder="Select the period to reconcile…"
            onValueChange={(_, opt) => {
              const raw = opt?.raw || null;
              setSelectedPeriodRaw(raw);
              if (raw?.end_date) {
                setValue('as_of_date', raw.end_date, { shouldValidate: true });
              }
            }}
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            name="as_of_date"
            label="Cut-off date"
            min={selectedPeriodRaw?.start_date}
            max={selectedPeriodRaw?.end_date}
            helpText="Defaults to the period end. Must fall inside the period."
          />
        </Col>

        <Col md={6}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={2}
            placeholder="Optional context for the reviewer…"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default CreateReconciliationModal;
