'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Card, CardBody } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import CrudModal from '@/components/crud/CrudModal';
import {
  RHFDropdown,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFTextarea,
} from '@/components/form/rhf';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';
import { editBonusRecordSchema } from '../schemas/bonusRecordSchema';
import { BONUS_RECORD_CONFIG } from '../config/module.config';
import BonusBreakdownCard from '../components/BonusBreakdownCard';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

export default function EditBonusRecordModal({
  show,
  onHide,
  record = null,
  companyId,
  onSubmit: parentOnSubmit,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const [breakdown, setBreakdown] = useState(null);
  const [calculatingAmount, setCalculatingAmount] = useState(false);

  // Directly extract company_id from response or prop (no fallback)
  const resolvedCompanyId = companyId || record?.company_id;

  const employee = record?.employee_details || {};
  const employeeId = employee.employee_id || record?.employee || '';
  const employeeName = employee.employee_full_name || record?.employee_full_name || 'Employee';

  const defaultValues = useMemo(
    () => ({
      bonus_type: record?.bonus_type_details?.id ? String(record.bonus_type_details.id) : (record?.bonus_type ? String(record.bonus_type) : ''),
      pay_period: record?.pay_period_details?.id ? String(record.pay_period_details.id) : (record?.pay_period ? String(record.pay_period) : ''),
      bonus_amount: record?.bonus_amount ? String(record.bonus_amount) : '',
      bonus_date: record?.bonus_date || '',
      remarks: record?.remarks || '',
    }),
    [record]
  );

  const form = useForm({
    resolver: zodResolver(editBonusRecordSchema),
    defaultValues,
  });

  const { reset, setError, setValue, watch } = form;
  const watchedBonusType = watch('bonus_type');
  const watchedBonusAmount = watch('bonus_amount');

  // Reset form with record values on open
  useEffect(() => {
    if (show && record) {
      reset({
        bonus_type: record.bonus_type_details?.id ? String(record.bonus_type_details.id) : (record.bonus_type ? String(record.bonus_type) : ''),
        pay_period: record.pay_period_details?.id ? String(record.pay_period_details.id) : (record.pay_period ? String(record.pay_period) : ''),
        bonus_amount: record.bonus_amount ? String(record.bonus_amount) : '',
        bonus_date: record.bonus_date || '',
        remarks: record.remarks || '',
      });
      setBreakdown(null);
      setCalculatingAmount(false);
    }
  }, [show, record, reset]);

  // Recalculate amount if bonus type changes
  useEffect(() => {
    let isMounted = true;
    const triggerCalc = async () => {
      if (!employeeId || !watchedBonusType) {
        setBreakdown(null);
        return;
      }

      // If matches original bonus type and record already has calculation, don't refetch unless changed
      const originalBtId = String(record?.bonus_type_details?.id || record?.bonus_type || '');
      if (watchedBonusType === originalBtId && !breakdown) {
        return;
      }

      setCalculatingAmount(true);
      try {
        const res = await bonusRecordsApi.fetchBonusAmount(employeeId, watchedBonusType);
        if (!isMounted) return;

        setBreakdown(res || null);
        if (res && res.calculated_amount !== undefined && res.calculated_amount !== null) {
          setValue('bonus_amount', String(res.calculated_amount), { shouldValidate: true });
        }
      } catch (err) {
        if (isMounted) setBreakdown(null);
        console.warn('Failed to calculate bonus amount:', err);
      } finally {
        if (isMounted) setCalculatingAmount(false);
      }
    };

    triggerCalc();

    return () => {
      isMounted = false;
    };
  }, [watchedBonusType, employeeId, record, setValue, breakdown]);

  // Mutation for updating record
  const mutation = useMutation({
    mutationFn: (values) => {
      const payload = {
        bonus_type: Number(values.bonus_type),
        pay_period: Number(values.pay_period),
        bonus_amount: String(values.bonus_amount).trim(),
        bonus_date: values.bonus_date,
        remarks: values.remarks !== undefined ? String(values.remarks).trim() : '',
      };
      return bonusRecordsApi.update(record?.id, payload);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [BONUS_RECORD_CONFIG.queryKey] });
      const toastMsg =
        data?.detail || data?.message || data?.msg || 'Bonus record updated successfully.';
      showToast(toastMsg, 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to update bonus record.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    if (parentOnSubmit) {
      parentOnSubmit(record?.id, values);
    } else {
      mutation.mutate(values);
    }
  };

  const isSubmitting = parentSubmitting || mutation.isPending;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Bonus Record"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Update Record"
    >
      <Row className="g-3">
        {/* 1. Read-only Employee Summary Card */}
        <Col xs={12}>
          <Card className="border bg-light shadow-none mb-0">
            <CardBody className="p-3">
              <div className="d-flex align-items-center gap-3">
                <div className="avatar-sm rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center">
                  <IconifyIcon icon="solar:user-broken" className="fs-20" />
                </div>
                <div>
                  <h6 className="mb-0 text-dark fw-bold fs-13">{employeeName}</h6>
                  <span className="text-muted fs-11 font-monospace">
                    ID: {employeeId || '—'}
                    {employee.department || employee.designation
                      ? ` • ${[employee.department, employee.designation].filter(Boolean).join(' - ')}`
                      : ''}
                  </span>
                </div>
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* 2. Bonus Type Dropdown */}
        <Col xs={12} md={6}>
          <RHFDropdown
            name="bonus_type"
            type="bonus_type"
            label="Bonus Type"
            placeholder="Select Bonus Type..."
            utilsApi={bonusRecordsApi.getUtils}
            companyId={resolvedCompanyId}
            required
          />
        </Col>

        {/* Bonus Calculation Breakdown Card */}
        {(calculatingAmount || breakdown) && (
          <Col xs={12}>
            <BonusBreakdownCard
              data={breakdown}
              loading={calculatingAmount}
              enteredAmount={watchedBonusAmount}
              onUseAmount={(amount) =>
                setValue('bonus_amount', String(amount), { shouldValidate: true })
              }
            />
          </Col>
        )}

        {/* 3. Pay Period Dropdown */}
        <Col xs={12} md={6}>
          <RHFDropdown
            name="pay_period"
            type="pay_period"
            label="Pay Period"
            placeholder="Select Pay Period..."
            utilsApi={bonusRecordsApi.getUtils}
            companyId={resolvedCompanyId}
            required
          />
        </Col>

        {/* 4. Awarded Bonus Amount */}
        <Col xs={12} md={6}>
          <RHFCurrencyInput
            name="bonus_amount"
            label="Awarded Bonus Amount"
            placeholder="0.00"
            required
          />
        </Col>

        {/* 5. Bonus Effective Date */}
        <Col xs={12} md={6}>
          <RHFDatePicker
            name="bonus_date"
            label="Bonus Date"
            required
          />
        </Col>

        {/* 6. Remarks */}
        <Col xs={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks / Notes"
            placeholder="Optional comments or notes..."
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
