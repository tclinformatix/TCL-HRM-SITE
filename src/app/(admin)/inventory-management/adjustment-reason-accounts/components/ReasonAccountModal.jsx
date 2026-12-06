'use client';

import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal, RHFDropdown, RHFSwitch } from '@/core';
import { reasonAccountApi } from '../utils/reasonAccountApi';
import {
  reasonAccountSchema,
  getDefaultReasonAccountValues,
  normalizeReasonAccountPayload,
} from '../config/form.config';

/**
 * Maps one stock-adjustment reason code to a GL account for a company.
 * `row` carries an `id` when a mapping already exists, or null when unmapped.
 */
export default function ReasonAccountModal({
  show,
  onHide,
  row = null,
  companyId = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(row?.id);

  const form = useForm({
    resolver: zodResolver(reasonAccountSchema),
    defaultValues: getDefaultReasonAccountValues(row),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultReasonAccountValues(row));
    }
  }, [show, row, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeReasonAccountPayload(values, { row, companyId });
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`${isEdit ? 'Edit' : 'Map'} — ${row?.reason_code_display || 'Reason Account'}`}
      icon={isEdit ? 'solar:pen-broken' : 'solar:book-bookmark-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Save"
      size="md"
      guideId={guideId}
    >
      <Row className="gy-3">
        <Col xs={12}>
          <RHFDropdown
            name="gl_account_id"
            type="erp_inv_reason_account"
            label="Gain / Loss Account"
            placeholder="Select GL Account…"
            required
            utilsApi={reasonAccountApi.getUtils}
            companyId={companyId}
            disabled={submitting || !companyId}
          />
          <div className="fs-11 text-muted mt-1">
            Adjustments carrying this reason will post their gain/loss leg here instead of the item
            category adjustment account.
          </div>
        </Col>

        <Col xs={12}>
          <RHFSwitch
            control={form.control}
            name="is_active"
            label="Active"
            disabled={submitting}
          />
          <div className="fs-11 text-muted mt-1">
            Switch off to fall back to the item category account without deleting the mapping.
          </div>
        </Col>
      </Row>
    </CrudModal>
  );
}
