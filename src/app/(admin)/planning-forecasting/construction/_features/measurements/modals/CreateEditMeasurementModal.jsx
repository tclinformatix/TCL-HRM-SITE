'use client';

import { useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { ceilTo3Decimals } from '@/utils/numberFormatter';
import { measurementApi } from '../../../utils/constructionApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const measurementSchema = z.object({
  boq_line: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, 'BOQ line is required.'),
  schedule: optStr,
  schedule_task: optStr,
  location_ref: optStr,
  period_from: optStr,
  period_to: optStr,
  current_qty: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => v.length > 0 && !Number.isNaN(Number(v)) && Number(v) > 0,
      'Current quantity must be greater than 0.'
    ),
  is_joint_measurement: z.boolean().optional().default(false),
});

const EMPTY_MEASUREMENT = {
  boq_line: '',
  schedule: '',
  schedule_task: '',
  location_ref: '',
  period_from: '',
  period_to: '',
  current_qty: '',
  is_joint_measurement: false,
};

const CreateEditMeasurementModal = ({
  show = false,
  onHide = () => {},
  project,
  measurementId = null,
  onSaved,
  onSubmit,
  submitting = false,
}) => {
  const isEdit = Boolean(measurementId);

  const form = useForm({
    resolver: zodResolver(measurementSchema),
    defaultValues: EMPTY_MEASUREMENT,
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const boqLineVal = useWatch({ control, name: 'boq_line' }) || '';
  const scheduleVal = useWatch({ control, name: 'schedule' }) || '';
  const scheduleTaskVal = useWatch({ control, name: 'schedule_task' }) || '';

  const { data: detailRes, isLoading: loadingDetails } = useQuery({
    queryKey: ['construction-measurement-detail', measurementId],
    enabled: Boolean(show && isEdit),
    queryFn: () => measurementApi.getById(measurementId),
  });

  const { options, fetchers } = useDependencyDropdowns(
    measurementApi.getUtils,
    {
      project: {
        value: show ? project || '' : '',
        queryParamKey: 'project_code',
      },
      boq_line: {
        value: boqLineVal,
        dependsOn: 'project',
        apiKey: 'boq_line',
        queryParamKey: 'boq_line',
        responseKey: 'boq_line',
        searchParam: 'boq_line_search',
        pageParam: 'boq_line_page',
        label: 'BOQ Line',
        valueKey: 'id',
        labelKey: (item) =>
          item.item_name && item.item_name !== 'null' && item.item_name !== 'None'
            ? `${item.code} - ${item.item_name}`
            : item.code,
      },
      schedule: {
        value: scheduleVal,
        dependsOn: 'project',
        apiKey: 'schedule',
        queryParamKey: 'schedule_id',
        responseKey: 'schedule',
        searchParam: 'schedule_search',
        pageParam: 'schedule_page',
        label: 'Schedule',
        valueKey: 'id',
        labelKey: 'title',
      },
      schedule_task: {
        value: scheduleTaskVal,
        dependsOn: 'schedule',
        apiKey: 'schedule_task',
        queryParamKey: 'schedule_task',
        responseKey: 'schedule_task',
        searchParam: 'schedule_task_search',
        pageParam: 'schedule_task_page',
        label: 'Schedule Task',
        valueKey: 'id',
        labelKey: (item) => `${item.wbs_code} - ${item.task_name}`,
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
    if (isEdit) {
      if (!detailRes) return;
      const key = `edit:${measurementId}`;
      if (initializedKeyRef.current === key) return;
      initializedKeyRef.current = key;
      reset({
        boq_line: detailRes.boq_line ? String(detailRes.boq_line) : '',
        schedule:
          detailRes.schedule || detailRes.schedule_id
            ? String(detailRes.schedule || detailRes.schedule_id)
            : '',
        schedule_task:
          detailRes.schedule_task || detailRes.schedule_task_id
            ? String(detailRes.schedule_task || detailRes.schedule_task_id)
            : '',
        location_ref: detailRes.location_ref || '',
        period_from: detailRes.period_from || '',
        period_to: detailRes.period_to || '',
        current_qty:
          detailRes.current_qty != null ? String(detailRes.current_qty) : '',
        is_joint_measurement: Boolean(detailRes.is_joint_measurement),
      });
    } else {
      const key = `create:${project || ''}`;
      if (initializedKeyRef.current === key) return;
      initializedKeyRef.current = key;
      reset(EMPTY_MEASUREMENT);
    }
  }, [show, isEdit, detailRes, measurementId, project, reset]);

  const handleValidSubmit = async (vals) => {
    const payload = {
      boq_line: vals.boq_line,
      schedule_task: vals.schedule_task || null,
      location_ref: vals.location_ref || '',
      period_from: vals.period_from || null,
      period_to: vals.period_to || null,
      current_qty: ceilTo3Decimals(vals.current_qty).toFixed(3),
      is_joint_measurement: Boolean(vals.is_joint_measurement),
    };
    if (!isEdit) {
      payload.project = project;
    }

    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      if (isEdit) {
        await measurementApi.update(measurementId, payload);
        showToast('Measurement updated.', 'success');
      } else {
        await measurementApi.create(payload);
        showToast('Measurement recorded.', 'success');
      }
      onSaved?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save measurement.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Update Work Measurement' : 'Record Work Measurement'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={isEdit ? 'Update' : 'Record'}
      submitting={Boolean(submitting || isSubmitting)}
      loading={Boolean(isEdit && loadingDetails)}
    >
      <InfoAlert variant="info" className="mb-3">
        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
        Cumulative auto-computes; over-measurement beyond BOQ quantity is blocked.
      </InfoAlert>
      <Row className="g-3">
        <Col md={12}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            BOQ Line <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="boq_line"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.boq_line || []}
                fetchOptions={fetchers.boq_line}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select BOQ line"
                showIcon={false}
              />
            )}
          />
          {errors.boq_line?.message && (
            <div className="text-danger fs-11 mt-1">
              {errors.boq_line.message}
            </div>
          )}
        </Col>

        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">Schedule</Form.Label>
          <Controller
            control={control}
            name="schedule"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.schedule || []}
                fetchOptions={fetchers.schedule}
                value={field.value || ''}
                onChange={(e) => {
                  field.onChange(readEventValue(e));
                  setValue('schedule_task', '');
                }}
                placeholder="Select schedule"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Schedule Task
          </Form.Label>
          <Controller
            control={control}
            name="schedule_task"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.schedule_task || []}
                fetchOptions={fetchers.schedule_task}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder={
                  !scheduleVal ? 'Select schedule first' : 'Select schedule task'
                }
                disabled={!scheduleVal}
                showIcon={false}
              />
            )}
          />
        </Col>

        <Col md={6}>
          <RHFTextInput
            name="location_ref"
            label="Location Ref"
            placeholder="e.g. site/block/level"
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="current_qty"
            label="Current Qty"
            required
            step="0.001"
            placeholder="Enter quantity (> 0)"
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker name="period_from" label="Period From" />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="period_to" label="Period To" />
        </Col>

        <Col md={12}>
          <RHFSwitch
            name="is_joint_measurement"
            label="Is Joint Measurement"
            description="Mark if verified jointly with client representative."
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default CreateEditMeasurementModal;
