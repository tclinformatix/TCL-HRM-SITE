'use client';

import { useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFTextarea,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { dprApi } from '../../utils/siteApi';
import {
  buildDprLinePayload,
  dprLineSchema,
} from '../../../../daily-progress/[id]/config/form.config';

const DprLineModal = ({
  show = false,
  onHide = () => {},
  dprId,
  project,
  company = '',
  companyId = '',
  line = null,
  record = null,
  onSaved,
  onSubmit,
  submitting = false,
}) => {
  const activeLine = line || record || null;
  const resolvedCompany = company || companyId || '';

  const form = useForm({
    resolver: zodResolver(dprLineSchema),
    defaultValues: {
      line_type: 'work_done',
      trade_resource_ref: '',
      headcount: '',
      hours: '',
      boq_line: '',
      quantity_done: '',
      remarks: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { isSubmitting },
  } = form;

  const lineType = useWatch({ control, name: 'line_type' }) || 'work_done';
  const isLabourOrEquipment =
    lineType === 'labour' || lineType === 'equipment';

  const { options, fetchers } = useDependencyDropdowns(
    dprApi.getUtils,
    {
      company: {
        value: show ? resolvedCompany : '',
        queryParamKey: 'company_id',
      },
      project: {
        value: show ? project || '' : '',
        queryParamKey: 'project_code',
      },
      boq_line: {
        dependsOn: 'project',
        apiKey: 'boq_line',
        queryParamKey: 'project_code',
        valueKey: 'id',
        labelKey: (item) => `${item.code} — ${item.item_name}`,
      },
      line_type: {
        dependsOn: 'company',
        apiKey: 'static',
        responseKey: 'line_type_choice',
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
    const key = activeLine?.id ? `edit:${activeLine.id}` : 'create';
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;

    if (activeLine) {
      reset({
        line_type: activeLine.line_type || 'work_done',
        trade_resource_ref: activeLine.trade_resource_ref || '',
        headcount:
          activeLine.headcount != null ? String(activeLine.headcount) : '',
        hours:
          activeLine.hours != null ? Number(activeLine.hours).toFixed(3) : '',
        boq_line: activeLine.boq_line ? String(activeLine.boq_line) : '',
        quantity_done:
          activeLine.quantity_done != null
            ? Number(activeLine.quantity_done).toFixed(3)
            : '',
        remarks: activeLine.remarks || '',
      });
    } else {
      reset({
        line_type: 'work_done',
        trade_resource_ref: '',
        headcount: '',
        hours: '',
        boq_line: '',
        quantity_done: '',
        remarks: '',
      });
    }
  }, [show, activeLine, reset]);

  const handleValidSubmit = async (vals) => {
    const payload = buildDprLinePayload(vals);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      if (activeLine?.id) {
        await dprApi.updateLine(activeLine.id, payload);
        showToast('DPR line updated.', 'success');
      } else {
        await dprApi.addLine(dprId, payload);
        showToast('DPR line added.', 'success');
      }
      onSaved?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save DPR line.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={activeLine ? 'Edit DPR Line' : 'Add DPR Line'}
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={activeLine ? 'Update Line' : 'Add Line'}
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Line Type <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="line_type"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.line_type || []}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select Line Type"
                showIcon={false}
              />
            )}
          />
        </Col>

        {isLabourOrEquipment ? (
          <>
            <Col md={6}>
              <RHFTextInput
                name="trade_resource_ref"
                label="Resource / Trade Reference"
                placeholder="e.g. Mason Crew, Excavator 01"
              />
            </Col>
            <Col md={6}>
              <RHFNumberInput
                name="headcount"
                label="Headcount"
                step="1"
                min={0}
              />
            </Col>
            <Col md={6}>
              <RHFNumberInput name="hours" label="Hours" step="0.1" min={0} />
            </Col>
          </>
        ) : (
          <>
            <Col md={6}>
              <Form.Label className="fs-12 fw-semibold mb-1">
                BOQ Line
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
                    placeholder="Select BOQ Line"
                    showIcon={false}
                  />
                )}
              />
            </Col>
            <Col md={6}>
              <RHFNumberInput
                name="quantity_done"
                label="Quantity Done"
                step="0.001"
                min={0}
              />
            </Col>
          </>
        )}

        <Col md={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={2}
            placeholder="Enter remarks"
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default DprLineModal;
