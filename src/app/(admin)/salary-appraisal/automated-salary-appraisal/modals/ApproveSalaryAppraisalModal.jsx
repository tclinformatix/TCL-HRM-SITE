'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal } from '@/components/crud/CrudModal';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
  RHFDropdown,
  RHFPercentInput,
} from '@/components/form/rhf';
import { automatedSalaryAppraisalApi } from '../utils/automatedSalaryAppraisalApi';
import { approveSalaryAppraisalSchema } from '../schemas/automatedSalaryAppraisalSchema';
import { formatCurrency } from '@/utils/numberFormatter';

export default function ApproveSalaryAppraisalModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
}) {
  const companyId =
    record?.company_details?.id ? String(record.company_details.id) : '';

  const baseSalary = useMemo(() => {
    return parseFloat(record?.current_salary || 0);
  }, [record?.current_salary]);

  const isIncrement = (record?.appraisal_type || '').toLowerCase() === 'increment';

  const form = useForm({
    resolver: zodResolver(approveSalaryAppraisalSchema),
    defaultValues: {
      change_by: '',
      final_designation: '',
      final_salary_structure: '',
      final_working_location: '',
      final_department: '',
    },
  });

  const { reset, watch } = form;
  const watchedChangeBy = watch('change_by');
  const selectedLocation = watch('final_working_location');

  useEffect(() => {
    if (show && record) {
      const desId =
        record?.final_designation_details?.id ||
        record?.current_designation_details?.id ||
        '';
      const structId =
        record?.final_salary_structure_details?.id ||
        record?.current_salary_structure_details?.id ||
        '';
      const locId =
        record?.final_working_location_details?.id ||
        record?.current_working_location_details?.id ||
        '';
      const deptId =
        record?.final_department_details?.id ||
        record?.current_department_details?.id ||
        '';

      reset({
        change_by: record?.change_by ? String(parseFloat(record.change_by)) : '0',
        final_designation: desId ? Number(desId) : '',
        final_salary_structure: structId ? Number(structId) : '',
        final_working_location: locId ? Number(locId) : '',
        final_department: deptId ? Number(deptId) : '',
      });
    }
  }, [show, record, reset]);

  // Live calculation breakdown
  const calculation = useMemo(() => {
    const pct = parseFloat(watchedChangeBy);
    if (isNaN(pct) || pct < 0 || baseSalary <= 0) {
      return {
        baseSalary,
        deltaAmount: 0,
        finalSalary: baseSalary,
      };
    }

    const deltaAmount = (baseSalary * (pct / 100));
    const finalSalary = isIncrement
      ? baseSalary + deltaAmount
      : Math.max(0, baseSalary - deltaAmount);

    return {
      baseSalary,
      deltaAmount,
      finalSalary,
    };
  }, [baseSalary, watchedChangeBy, isIncrement]);

  const handleFormSubmit = (data) => {
    const payload = {
      change_by: String(parseFloat(data.change_by).toFixed(2)),
      final_designation: Number(data.final_designation),
      final_salary_structure: Number(data.final_salary_structure),
      final_working_location: Number(data.final_working_location),
      final_department: Number(data.final_department),
    };
    onSubmit?.(payload);
  };

  const emp = record?.employee_details || {};

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Approve Automated Salary Appraisal"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Approve & Apply"
    >
      <Row className="g-3">
        {/* 1. Employee Profile Header */}
        <Col md={12}>
          <div className="p-3 border rounded-2 bg-light-subtle">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2 pb-2 border-bottom">
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:user-circle-bold" className="text-primary fs-22" />
                <div>
                  <span className="fw-semibold text-dark fs-14 d-block">
                    {emp.employee_full_name || emp.name || 'Employee'}
                  </span>
                  <span className="text-muted fs-11 font-monospace">
                    ID: {emp.employee_id || '—'}
                  </span>
                </div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <StatusBadge value={emp.employee_status || 'Active'} />
                <StatusBadge value={record?.auto_created_approval_status || 'Pending'} />
              </div>
            </div>

            {/* Live Appraisal Metric Bar */}
            <div className="p-2 border rounded bg-body d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div>
                <span className="text-muted fs-11 d-block">Current Salary</span>
                <span className="fw-bold text-dark fs-13 font-monospace">
                  {formatCurrency(calculation.baseSalary)}
                </span>
              </div>
              <div className="text-center">
                <span className="text-muted fs-11 d-block">Adjustment Rate</span>
                <Badge
                  bg={isIncrement ? 'success' : 'danger'}
                  className={`fs-12 fw-semibold px-2 ${
                    isIncrement ? 'badge-soft-success' : 'badge-soft-danger'
                  }`}
                >
                  {watchedChangeBy ? `${isIncrement ? '+' : '-'}${watchedChangeBy}%` : '0.00%'}
                </Badge>
              </div>
              <div className="text-center">
                <span className="text-muted fs-11 d-block">Delta Amount</span>
                <span className="fw-semibold text-primary fs-13 font-monospace">
                  {isIncrement ? '+' : '-'}{formatCurrency(calculation.deltaAmount)}
                </span>
              </div>
              <div className="text-end">
                <span className="text-muted fs-11 d-block">Projected Approved Salary</span>
                <span className="fw-bold text-success fs-14 font-monospace">
                  {formatCurrency(calculation.finalSalary)}
                </span>
              </div>
            </div>
          </div>
        </Col>

        {/* 2. Adjustment Percentage Input */}
        <Col md={12}>
          <RHFPercentInput
            name="change_by"
            label={`Adjustment Rate (${isIncrement ? '+' : '-'}%)`}
            placeholder="e.g. 10.00"
            required
          />
        </Col>

        {/* 3. Placement Dropdowns (Abstracted via Dropdown Registry) */}
        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={automatedSalaryAppraisalApi.getUtils}
            companyId={companyId}
            initialOption={
              record?.final_designation_details || record?.current_designation_details
                ? {
                    value: String(
                      record?.final_designation_details?.id ||
                        record?.current_designation_details?.id
                    ),
                    label:
                      record?.final_designation_details?.title ||
                      record?.current_designation_details?.title,
                  }
                : undefined
            }
            label="Final Designation"
            placeholder="Select Designation..."
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_salary_structure"
            type="salary_structure"
            utilsApi={automatedSalaryAppraisalApi.getUtils}
            companyId={companyId}
            initialOption={
              record?.final_salary_structure_details || record?.current_salary_structure_details
                ? {
                    value: String(
                      record?.final_salary_structure_details?.id ||
                        record?.current_salary_structure_details?.id
                    ),
                    label:
                      record?.final_salary_structure_details?.structure_name ||
                      record?.current_salary_structure_details?.structure_name,
                  }
                : undefined
            }
            label="Final Salary Structure"
            placeholder="Select Salary Structure..."
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_working_location"
            type="location"
            utilsApi={automatedSalaryAppraisalApi.getUtils}
            companyId={companyId}
            resetFieldsOnChange={['final_department']}
            initialOption={
              record?.final_working_location_details || record?.current_working_location_details
                ? {
                    value: String(
                      record?.final_working_location_details?.id ||
                        record?.current_working_location_details?.id
                    ),
                    label:
                      record?.final_working_location_details?.name ||
                      record?.current_working_location_details?.name,
                  }
                : undefined
            }
            label="Final Working Location"
            placeholder="Select Location..."
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_department"
            type="department"
            utilsApi={automatedSalaryAppraisalApi.getUtils}
            companyId={companyId}
            dependencies={{ locationId: selectedLocation }}
            initialOption={
              record?.final_department_details || record?.current_department_details
                ? {
                    value: String(
                      record?.final_department_details?.id ||
                        record?.current_department_details?.id
                    ),
                    label:
                      record?.final_department_details?.name ||
                      record?.current_department_details?.name,
                  }
                : undefined
            }
            label="Final Department"
            placeholder="Select Department..."
            required
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
