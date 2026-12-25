'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Row, Col, Card, CardBody } from 'react-bootstrap';
import { useForm } from 'react-hook-form';

import {
  CrudModal,
  RHFDropdown,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFTextarea,
  IconifyIcon,
  zodResolver,
} from '@/core';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';
import { editBonusRecordSchema } from '../config/form.config';
import BonusBreakdownCard from '../components/BonusBreakdownCard';

export default function EditBonusRecordModal({
  show,
  onHide,
  record = null,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const [breakdown, setBreakdown] = useState(null);
  const [calculatingAmount, setCalculatingAmount] = useState(false);
  const calcRequestIdRef = useRef(0);
  const amountEditVersionRef = useRef(0);
  const isProgrammaticAmountRef = useRef(false);
  const prevBonusTypeRef = useRef('');

  // Extract company_id from record with safe fallbacks
  const resolvedCompanyId =
    record?.company_id ||
    record?.company ||
    record?.employee_details?.company_id ||
    record?.employee_details?.company;

  const employee = record?.employee_details || {};
  const employeeId = employee.employee_id || record?.employee;
  const employeeName = employee.employee_full_name || record?.employee_full_name;
  const originalBonusTypeId = record?.bonus_type_details?.id
    ? String(record.bonus_type_details.id)
    : record?.bonus_type
    ? String(record.bonus_type)
    : '';
  const originalBonusAmount =
    record?.bonus_amount !== undefined && record?.bonus_amount !== null
      ? String(record.bonus_amount)
      : '';

  const defaultValues = useMemo(
    () => ({
      bonus_type: originalBonusTypeId,
      pay_period: record?.pay_period_details?.id ? String(record.pay_period_details.id) : (record?.pay_period ? String(record.pay_period) : ''),
      bonus_amount: originalBonusAmount,
      bonus_date: record?.bonus_date || '',
      remarks: record?.remarks || '',
    }),
    [record, originalBonusTypeId, originalBonusAmount]
  );

  const form = useForm({
    resolver: zodResolver(editBonusRecordSchema),
    defaultValues,
  });

  const { reset, setValue, watch } = form;
  const watchedBonusType = watch('bonus_type');
  const watchedBonusAmount = watch('bonus_amount');

  const setBonusAmountProgrammatically = useCallback(
    (value, options = {}) => {
      isProgrammaticAmountRef.current = true;
      try {
        setValue('bonus_amount', value, options);
      } finally {
        isProgrammaticAmountRef.current = false;
      }
    },
    [setValue]
  );

  // Track manual operator edits to bonus_amount so pending recalculations never overwrite them
  useEffect(() => {
    const subscription = watch((_values, { name }) => {
      if (name === 'bonus_amount' && !isProgrammaticAmountRef.current) {
        amountEditVersionRef.current += 1;
      }
    });
    return () => subscription.unsubscribe();
  }, [watch]);

  // Reset form with record values on open
  useEffect(() => {
    if (show && record) {
      calcRequestIdRef.current += 1;
      amountEditVersionRef.current = 0;
      prevBonusTypeRef.current = originalBonusTypeId;
      isProgrammaticAmountRef.current = true;
      try {
        reset({
          bonus_type: originalBonusTypeId,
          pay_period: record.pay_period_details?.id ? String(record.pay_period_details.id) : (record.pay_period ? String(record.pay_period) : ''),
          bonus_amount: originalBonusAmount,
          bonus_date: record.bonus_date || '',
          remarks: record.remarks || '',
        });
      } finally {
        isProgrammaticAmountRef.current = false;
      }
      setBreakdown(null);
      setCalculatingAmount(false);
    }
  }, [show, record, reset, originalBonusTypeId, originalBonusAmount]);

  // Recalculate amount only when employeeId or watchedBonusType changes (never driven by breakdown)
  useEffect(() => {
    if (!show || !record) {
      calcRequestIdRef.current += 1;
      setCalculatingAmount(false);
      return undefined;
    }

    const currentType = String(watchedBonusType || '');
    const previousType = prevBonusTypeRef.current;
    const typeChanged = previousType !== currentType;
    prevBonusTypeRef.current = currentType;

    if (!employeeId || !currentType) {
      calcRequestIdRef.current += 1;
      setBreakdown(null);
      setCalculatingAmount(false);
      if (typeChanged) {
        setBonusAmountProgrammatically('', { shouldValidate: false });
      }
      return undefined;
    }

    // Preserve the saved amount when bonus type matches the record's original bonus type
    if (currentType === originalBonusTypeId) {
      calcRequestIdRef.current += 1;
      setBreakdown(null);
      setCalculatingAmount(false);
      if (typeChanged) {
        setBonusAmountProgrammatically(originalBonusAmount, { shouldValidate: true });
      }
      return undefined;
    }

    // Bonus type changed to a different type: clear the prior type's amount so it cannot be submitted for the new type
    if (typeChanged) {
      setBreakdown(null);
      setBonusAmountProgrammatically('', { shouldValidate: false });
    }

    const requestId = ++calcRequestIdRef.current;
    const editVersionAtStart = amountEditVersionRef.current;

    const triggerCalc = async () => {
      setCalculatingAmount(true);
      try {
        const res = await bonusRecordsApi.fetchBonusAmount(employeeId, currentType);
        if (calcRequestIdRef.current !== requestId) return;

        setBreakdown(res || null);
        if (
          res &&
          res.calculated_amount !== undefined &&
          res.calculated_amount !== null &&
          amountEditVersionRef.current === editVersionAtStart
        ) {
          setBonusAmountProgrammatically(String(res.calculated_amount), {
            shouldValidate: true,
          });
        }
      } catch {
        if (calcRequestIdRef.current !== requestId) return;
        setBreakdown(null);
      } finally {
        if (calcRequestIdRef.current === requestId) {
          setCalculatingAmount(false);
        }
      }
    };

    triggerCalc();

    return () => {
      calcRequestIdRef.current += 1;
    };
  }, [
    show,
    record,
    employeeId,
    watchedBonusType,
    originalBonusTypeId,
    originalBonusAmount,
    setBonusAmountProgrammatically,
  ]);

  const handleSubmit = (values) => {
    const payload = {
      bonus_type: Number(values.bonus_type),
      pay_period: Number(values.pay_period),
      bonus_amount: String(values.bonus_amount).trim(),
      bonus_date: values.bonus_date,
      remarks: values.remarks ? String(values.remarks).trim() : '',
    };
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Bonus Record"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Update Record"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* 1. Read-only Employee Summary Card */}
        <Col xs={12}>
          <Card className="border bg-body-tertiary shadow-none mb-0">
            <CardBody className="p-3">
              <div className="d-flex align-items-center gap-3">
                <div className="avatar-sm rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center">
                  <IconifyIcon icon="solar:user-broken" className="fs-20" />
                </div>
                <div>
                  <h6 className="mb-0 text-body-emphasis fw-bold fs-13">{employeeName}</h6>
                  <span className="text-muted fs-11 font-monospace">
                    {employeeId && `ID: ${employeeId}`}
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
