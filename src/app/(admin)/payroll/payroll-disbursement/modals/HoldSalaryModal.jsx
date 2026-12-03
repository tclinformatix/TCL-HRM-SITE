'use client';

import React, { useEffect } from 'react';
import { Alert } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  IconifyIcon,
  RHFDropdown,
  RHFTextarea,
  showToast,
  zodResolver,
} from '@/core';
import { formatCurrency } from '@/utils/numberFormatter';
import { payrollDisbursementApi } from '../utils/payrollDisbursementApi';
import { holdSalarySchema, toHoldSalaryPayload } from '../schemas/disbursementSchema';

/**
 * Put one or more salaries on hold.
 *
 * The salary stays calculated and owed; it simply cannot be paid until the hold is released.
 */
export default function HoldSalaryModal({ show, onHide, runId, rows = [], onHeld }) {
  const { data: categories = [] } = useQuery({
    queryKey: ['payroll-disbursement', 'hold-categories'],
    queryFn: async () => {
      const data = await payrollDisbursementApi.holdCategories();
      return Array.isArray(data) ? data : [];
    },
    enabled: Boolean(show),
    staleTime: 10 * 60 * 1000,
  });

  const {
    control,
    reset,
    handleSubmit,
    formState: { isSubmitting, isValid },
  } = useForm({
    resolver: zodResolver(holdSalarySchema),
    mode: 'onChange',
    defaultValues: {
      category: 'CLEARANCE_PENDING',
      reason: '',
    },
  });

  useEffect(() => {
    if (show) {
      reset({
        category: 'CLEARANCE_PENDING',
        reason: '',
      });
    }
  }, [show, reset]);

  const total = rows.reduce((sum, row) => sum + (parseFloat(row.outstanding) || 0), 0);

  const onFormSubmit = handleSubmit(async (values) => {
    if (rows.length === 0) return;
    try {
      const result = await payrollDisbursementApi.hold(
        runId,
        toHoldSalaryPayload(values, rows)
      );
      showToast(result?.message || 'Salary put on hold.', 'success');
      onHeld?.();
      onHide();
    } catch (err) {
      showToast(err?.message || 'Could not hold the salary.', 'danger');
    }
  });

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Hold Salary"
      onSubmit={onFormSubmit}
      submitLabel={
        isSubmitting ? 'Holding…' : `Hold ${rows.length} salar${rows.length === 1 ? 'y' : 'ies'}`
      }
      submitVariant="danger"
      submitting={isSubmitting}
      submitDisabled={isSubmitting || !isValid || rows.length === 0}
    >
      <Alert variant="warning" className="fs-12 py-2">
        <IconifyIcon icon="solar:hand-stars-broken" className="me-1" />
        {formatCurrency(total)} will not be payable until the hold is released. The salary stays
        calculated and owed.
      </Alert>

      <div className="border rounded mb-3 overflow-auto" style={{ maxHeight: 160 }}>
        {rows.map((row) => (
          <div
            key={row.employee_id}
            className="d-flex justify-content-between px-3 py-2 border-bottom fs-13"
          >
            <span>
              <span className="font-monospace fw-semibold">{row.employee_id}</span>
              <span className="text-muted ms-2">{row.employee_full_name}</span>
            </span>
            <span className="font-monospace">{formatCurrency(row.outstanding)}</span>
          </div>
        ))}
      </div>

      <RHFDropdown
        name="category"
        control={control}
        label="Why"
        options={categories}
        isClearable={false}
        disabled={isSubmitting}
      />

      <div className="mt-3">
        <RHFTextarea
          name="reason"
          control={control}
          label="Reason"
          required
          rows={3}
          placeholder="What must happen before this salary can be paid?"
          helpText="Shown to whoever releases the hold, and kept in the audit trail."
          disabled={isSubmitting}
        />
      </div>
    </CrudModal>
  );
}
