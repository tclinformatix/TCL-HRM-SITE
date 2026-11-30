'use client';

import React, { useEffect, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFMultiSelectDropdown,
  showToast,
  zodResolver,
} from '@/core';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import { guideAnchor } from '@/guidance/anchor';

const exportSummarySchema = z
  .object({
    company_id: z.union([z.string(), z.number()]).optional(),
    selected_date: z.string().optional().default(''),
    start_date: z.string().optional().default(''),
    end_date: z.string().optional().default(''),
    leave_status: z.string().optional().default(''),
    location_ids: z.array(z.union([z.string(), z.number()])).optional().default([]),
  })
  .refine(
    (data) => {
      if (data.selected_date || !data.start_date || !data.end_date) return true;
      return data.end_date >= data.start_date;
    },
    {
      message: 'End date cannot be earlier than start date.',
      path: ['end_date'],
    }
  );

const EMPTY_COMPANIES = [];

const ExportLeaveSummaryModal = ({
  show,
  onHide,
  companies = EMPTY_COMPANIES,
  selectedCompany = '',
}) => {
  const defaultCompanyId = selectedCompany || (companies[0]?.id ? String(companies[0].id) : '');
  const [exporting, setExporting] = useState(false);

  const form = useForm({
    resolver: zodResolver(exportSummarySchema),
    defaultValues: {
      company_id: defaultCompanyId,
      selected_date: '',
      start_date: '',
      end_date: '',
      leave_status: '',
      location_ids: [],
    },
  });

  const { reset, setValue, control } = form;
  const watchedCompany = useWatch({ control, name: 'company_id' });
  const watchedSelectedDate = useWatch({ control, name: 'selected_date' });
  const watchedStartDate = useWatch({ control, name: 'start_date' });
  const watchedEndDate = useWatch({ control, name: 'end_date' });

  useEffect(() => {
    if (show) {
      reset({
        company_id: defaultCompanyId,
        selected_date: '',
        start_date: '',
        end_date: '',
        leave_status: '',
        location_ids: [],
      });
    }
  }, [show, defaultCompanyId, reset]);

  const handleExport = async (values) => {
    setExporting(true);
    try {
      const locationIdsParam =
        Array.isArray(values.location_ids) && values.location_ids.length > 0
          ? values.location_ids.join(',')
          : undefined;

      const outcome = await leaveManagementApi.downloadLeaveRequestSummary({
        company_id: values.company_id || undefined,
        selected_date: values.selected_date || undefined,
        start_date: values.selected_date ? undefined : values.start_date || undefined,
        end_date: values.selected_date ? undefined : values.end_date || undefined,
        leave_status: values.leave_status || undefined,
        location_ids: locationIdsParam,
      });

      if (outcome?.queued) {
        showToast(
          outcome.detail || 'Summary report is being prepared and will be ready shortly.',
          'info'
        );
      } else {
        showToast('Leave request summary downloaded successfully.', 'success');
      }
      onHide?.();
    } catch (err) {
      showToast(err?.message || 'Failed to download leave request summary.', 'danger');
    } finally {
      setExporting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Export Leave Request Summary"
      guideId="employee-leave-management.export"
      size="lg"
      form={form}
      onSubmit={handleExport}
      submitLabel="Download Summary PDF"
      submitIcon="solar:download-minimalistic-broken"
      submitting={exporting}
      submitDisabled={exporting}
    >
      <Row className="g-3">
        {/* Company Selection */}
        <RHFCompanyField
          name="company_id"
          label="Company"
          utilsApi={leaveManagementApi.getUtils}
          resetFieldsOnChange={['location_ids']}
        />

        {/* Specific Selected Date */}
        <Col {...guideAnchor('employee-leave-management.export.field.selected_date')} md={12}>
          <RHFDatePicker
            name="selected_date"
            label="Specific Date (Optional)"
            helperText="Leave blank if filtering by date range below."
            onChange={(val) => {
              if (val) {
                setValue('start_date', '');
                setValue('end_date', '');
              }
            }}
          />
        </Col>

        {/* Date Range Filters */}
        <Col {...guideAnchor('employee-leave-management.export.field.start_date')} md={6}>
          <RHFDatePicker
            name="start_date"
            label="Start Date"
            disabled={Boolean(watchedSelectedDate)}
            onChange={(val) => {
              if (val && watchedEndDate && watchedEndDate < val) {
                setValue('end_date', val);
              }
            }}
          />
        </Col>

        <Col {...guideAnchor('employee-leave-management.export.field.end_date')} md={6}>
          <RHFDatePicker
            name="end_date"
            label="End Date"
            min={watchedStartDate || undefined}
            disabled={Boolean(watchedSelectedDate)}
          />
        </Col>

        {/* Leave Status */}
        <Col {...guideAnchor('employee-leave-management.export.field.leave_status')} md={12}>
          <RHFDropdown
            name="leave_status"
            type="status"
            label="Leave Status"
            placeholder="All Statuses (Optional)"
            utilsApi={leaveManagementApi.getUtils}
            isClearable
          />
        </Col>

        {/* Locations Multi-Select */}
        <Col {...guideAnchor('employee-leave-management.export.field.locations')} md={12}>
          <RHFMultiSelectDropdown
            name="location_ids"
            type="location"
            label="Locations (Optional)"
            placeholder="All locations included by default..."
            companyId={watchedCompany}
            reloadKey={watchedCompany}
            utilsApi={leaveManagementApi.getUtils}
            disabled={!watchedCompany}
            helperText="Leave empty to include all locations."
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default ExportLeaveSummaryModal;
