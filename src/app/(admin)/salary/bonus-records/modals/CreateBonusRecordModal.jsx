'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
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
import CompanyFilter from '@/components/ui/CompanyFilter';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';
import { bonusRecordSchema } from '../schemas/bonusRecordSchema';
import { BONUS_RECORD_CONFIG } from '../config/module.config';
import BonusBreakdownCard from '../components/BonusBreakdownCard';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

export default function CreateBonusRecordModal({
  show,
  onHide,
  companies = [],
  companyId,
  preselectedCompany,
  onSubmit: parentOnSubmit,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const [breakdown, setBreakdown] = useState(null);
  const [calculatingAmount, setCalculatingAmount] = useState(false);

  const activeCompany =
    companyId ||
    preselectedCompany ||
    (companies[0]?.id ? String(companies[0].id) : '');

  const defaultValues = useMemo(
    () => ({
      company: activeCompany || '',
      employee: '',
      bonus_type: '',
      pay_period: '',
      bonus_amount: '',
      bonus_date: new Date().toISOString().split('T')[0],
      remarks: '',
    }),
    [activeCompany]
  );

  const form = useForm({
    resolver: zodResolver(bonusRecordSchema),
    defaultValues,
  });

  const { reset, setError, setValue, watch } = form;
  const watchedCompany = watch('company');
  const watchedEmployee = watch('employee');
  const watchedBonusType = watch('bonus_type');
  const watchedBonusAmount = watch('bonus_amount');

  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      reset({
        ...defaultValues,
        company: activeCompany || '',
      });
      setBreakdown(null);
      setCalculatingAmount(false);
    }
  }, [show, reset, defaultValues, activeCompany]);

  // Auto-calculate bonus amount when employee and bonus_type are selected
  useEffect(() => {
    let isMounted = true;
    const triggerCalc = async () => {
      if (!watchedEmployee || !watchedBonusType) {
        setBreakdown(null);
        return;
      }

      setCalculatingAmount(true);
      try {
        const res = await bonusRecordsApi.fetchBonusAmount(
          watchedEmployee,
          watchedBonusType
        );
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
  }, [watchedEmployee, watchedBonusType, setValue]);

  // Mutation for creating record
  const mutation = useMutation({
    mutationFn: (values) => {
      const payload = {
        employee: String(values.employee || '').trim(),
        bonus_type: Number(values.bonus_type),
        pay_period: Number(values.pay_period),
        bonus_amount: String(values.bonus_amount).trim(),
        bonus_date: values.bonus_date,
        remarks: values.remarks ? String(values.remarks).trim() : '',
      };
      return bonusRecordsApi.create(payload);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [BONUS_RECORD_CONFIG.queryKey] });
      const toastMsg =
        data?.detail || data?.message || data?.msg || 'Bonus record created successfully.';
      showToast(toastMsg, 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to create bonus record.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    if (parentOnSubmit) {
      parentOnSubmit(values);
    } else {
      mutation.mutate(values);
    }
  };

  const isSubmitting = parentSubmitting || mutation.isPending;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Bonus Record"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Create Record"
    >
      <Row className="g-3">
        {/* 1. Company Selection */}
        <Col xs={12}>
          <CompanyFilter
            options={companies}
            value={watchedCompany}
            onChange={(e) => {
              const newCompany = e.target.value;
              setValue('company', newCompany, { shouldValidate: true });
              setValue('employee', '');
              setValue('bonus_type', '');
              setValue('pay_period', '');
              setValue('bonus_amount', '');
              setBreakdown(null);
            }}
            placeholder="Select Company"
            valueKey="id"
            labelKey="name"
          />
        </Col>

        {/* 2. Employee Dropdown */}
        <Col xs={12} md={6}>
          <RHFDropdown
            name="employee"
            type="employee"
            label="Employee"
            placeholder={watchedCompany ? 'Select Employee...' : 'Select Company first'}
            utilsApi={bonusRecordsApi.getUtils}
            companyId={watchedCompany}
            required
            disabled={!watchedCompany}
          />
        </Col>

        {/* 3. Bonus Type Dropdown */}
        <Col xs={12} md={6}>
          <RHFDropdown
            name="bonus_type"
            type="bonus_type"
            label="Bonus Type"
            placeholder={watchedCompany ? 'Select Bonus Type...' : 'Select Company first'}
            utilsApi={bonusRecordsApi.getUtils}
            companyId={watchedCompany}
            required
            disabled={!watchedCompany}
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

        {/* 4. Pay Period Dropdown */}
        <Col xs={12} md={6}>
          <RHFDropdown
            name="pay_period"
            type="pay_period"
            label="Pay Period"
            placeholder={watchedCompany ? 'Select Pay Period...' : 'Select Company first'}
            utilsApi={bonusRecordsApi.getUtils}
            companyId={watchedCompany}
            required
            disabled={!watchedCompany}
          />
        </Col>

        {/* 5. Awarded Bonus Amount */}
        <Col xs={12} md={6}>
          <RHFCurrencyInput
            name="bonus_amount"
            label="Awarded Bonus Amount"
            placeholder="0.00"
            required
          />
        </Col>

        {/* 6. Bonus Effective Date */}
        <Col xs={12} md={6}>
          <RHFDatePicker
            name="bonus_date"
            label="Bonus Date"
            required
          />
        </Col>

        {/* 7. Remarks */}
        <Col xs={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks / Notes"
            placeholder="Optional comments or notes regarding this bonus allocation..."
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
