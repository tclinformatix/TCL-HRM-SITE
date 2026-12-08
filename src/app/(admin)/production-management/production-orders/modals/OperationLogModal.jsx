'use client';

import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { operationLogApi } from '@/components/production/productionApi';
import { EMPTY_OPERATION_LOG, logSchema } from '../config/form.config';

/** Log hours and output on an operation; the ERP absorbs conversion at the work center's rate on the date. */
const OperationLogModal = ({ show = false, onHide = () => {}, order, onSaved }) => {
  const form = useForm({
    resolver: zodResolver(logSchema),
    defaultValues: { ...EMPTY_OPERATION_LOG, log_date: todayDhaka() },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const selectedOp = useWatch({ control, name: 'operation' }) || '';

  useEffect(() => {
    if (show) {
      reset({
        ...EMPTY_OPERATION_LOG,
        log_date: todayDhaka(),
        operation: order?.operations?.[0]?.id
          ? String(order.operations[0].id)
          : '',
      });
    }
  }, [show, order, reset]);

  const operation = order?.operations?.find(
    (o) => String(o.id) === String(selectedOp)
  );

  const handleValidSubmit = async (vals) => {
    try {
      const res = await operationLogApi.create({ order: order.id, ...vals });
      showToast(res?.message || 'Logged', 'success');
      onSaved?.(res?.data);
    } catch (err) {
      handleFormError(err, form, 'Failed to save operation log.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Log Operation — ${order?.order_no || ''}`}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Post Log"
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={8}>
          <Form.Group>
            <Form.Label className="fs-12 fw-semibold mb-1">
              Operation <span className="text-danger">*</span>
            </Form.Label>
            <Controller
              control={control}
              name="operation"
              render={({ field }) => (
                <UniversalSearchableDropdown
                  options={(order?.operations || []).map((o) => ({
                    value: String(o.id),
                    label: `${o.sequence} · ${o.name} @ ${o.work_center_name}`,
                  }))}
                  value={field.value || ''}
                  onChange={(e) => field.onChange(readEventValue(e))}
                  placeholder="Select operation"
                  showIcon={false}
                  error={errors.operation?.message}
                />
              )}
            />
            {operation && (
              <Form.Text className="text-muted fs-11">
                {operation.work_center_name} · planned{' '}
                {Number(operation.planned_hours)} h, logged{' '}
                {Number(operation.actual_labour_hours)} h labour so far
              </Form.Text>
            )}
          </Form.Group>
        </Col>
        <Col md={4}>
          <RHFDatePicker
            name="log_date"
            label="Date"
            required
            max={todayDhaka()}
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="labour_hours"
            label="Labour Hours"
            min={0}
            step="0.01"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="machine_hours"
            label="Machine Hours"
            min={0}
            step="0.01"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="output_quantity"
            label={`Output (${order?.uom_symbol || ''})`}
            helperText="Per-unit work centers charge on this."
            min={0}
            step="0.01"
          />
        </Col>
        <Col md={12}>
          <RHFTextInput name="remarks" label="Remarks" />
        </Col>
      </Row>
      <div className="text-muted fs-12 mt-2">
        Per-hour rates charge labour on labour hours, machine on machine hours
        and overhead on machine hours (labour hours when no machine ran).
      </div>
    </CrudModal>
  );
};

export default OperationLogModal;
