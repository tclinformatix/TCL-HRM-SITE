'use client';

import { useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextarea,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { dprApi } from '../../utils/siteApi';
import {
  buildDprPayload,
  dprSchema,
} from '../../../../daily-progress/[id]/config/form.config';

const DprModal = ({
  show = false,
  onHide = () => {},
  company = '',
  companyId = '',
  record = null,
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
}) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope();
  const isEdit = Boolean(record?.id);
  const resolvedCompany = company || companyId || scopeCompanyId || record?.company || '';

  const form = useForm({
    resolver: zodResolver(dprSchema),
    defaultValues: {
      project: '',
      report_date: todayDhaka(),
      location_ref: '',
      weather: 'clear',
      weather_lost_hours: '0.000',
      summary: '',
      issues: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const projectVal = useWatch({ control, name: 'project' }) || '';

  const { options, fetchers, hasMoreMap, nextUrlMap } = useDependencyDropdowns(
    dprApi.getUtils,
    {
      company: {
        value: show ? resolvedCompany : '',
        queryParamKey: 'company_id',
      },
      project: {
        value: projectVal,
        dependsOn: 'company',
        apiKey: 'project',
        queryParamKey: 'project_code',
        valueKey: 'project_code',
        labelKey: (item) => `${item.project_name} (${item.project_code})`,
      },
      weather: {
        dependsOn: 'company',
        apiKey: 'static',
        responseKey: 'weather_choice',
        valueKey: 'id',
        labelKey: 'name',
      },
    },
    { syncUrl: false }
  );

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initializedKeyRef.current = null;
      return;
    }
    const key = isEdit
      ? `edit:${record.id}:${record.updated_at || ''}`
      : 'create';
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;

    if (isEdit) {
      reset({
        project: record.project_code || record.project || '',
        report_date: record.report_date || '',
        location_ref: record.location_ref || '',
        weather: record.weather || 'clear',
        weather_lost_hours:
          record.weather_lost_hours != null
            ? Number(record.weather_lost_hours).toFixed(3)
            : '0.000',
        summary: record.summary || '',
        issues: record.issues || '',
      });
    } else {
      reset({
        project: '',
        weather: 'clear',
        report_date: todayDhaka(),
        weather_lost_hours: '0.000',
        location_ref: '',
        summary: '',
        issues: '',
      });
    }
  }, [show, record, isEdit, reset]);

  const handleValidSubmit = async (vals) => {
    const payload = buildDprPayload(vals, resolvedCompany);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      const res = isEdit
        ? await dprApi.update(record.id, payload)
        : await dprApi.create(payload);
      showToast(isEdit ? 'DPR updated.' : 'DPR created.', 'success');
      const savedRecord = res?.data || res;
      onSaved?.(savedRecord);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(
        err,
        form,
        `Failed to ${isEdit ? 'update' : 'create'} DPR.`
      );
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={
        isEdit ? 'Edit Daily Progress Report' : 'New Daily Progress Report'
      }
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      submitting={Boolean(submitting || isSubmitting)}
    >
      {!isEdit && (
        <InfoAlert variant="info" className="mb-3">
          <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
          Logging weather-lost hours auto-creates a Forecast weather DelayEvent on
          submit.
        </InfoAlert>
      )}
      <Row className="g-3">
        <Col md={8}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Project <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="project"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.project || []}
                fetchOptions={fetchers.project}
                hasMore={hasMoreMap.project}
                nextUrl={nextUrlMap.project}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Search and select project..."
                showIcon={false}
                disabled={isEdit}
              />
            )}
          />
          {errors.project?.message && (
            <div className="text-danger fs-11 mt-1">
              {errors.project.message}
            </div>
          )}
        </Col>
        <Col md={4}>
          <RHFDatePicker
            name="report_date"
            label="Date"
            required
            disabled={isEdit}
          />
        </Col>
        <Col md={12}>
          <RHFTextInput
            name="location_ref"
            label="Location"
            placeholder="e.g. Sector A, Block 3"
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">Weather</Form.Label>
          <Controller
            control={control}
            name="weather"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.weather || []}
                value={field.value || 'clear'}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select weather..."
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="weather_lost_hours"
            label="Weather Lost Hours"
            step="0.001"
            min={0}
          />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="summary"
            label="Summary"
            rows={2}
            placeholder="Enter daily progress summary..."
          />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="issues"
            label="Issues"
            rows={2}
            placeholder="Enter issues, delays or blockages..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default DprModal;
