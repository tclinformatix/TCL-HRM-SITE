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
  erpMoney,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { variationOrderApi } from '../../../utils/constructionApi';
import {
  VO_LINE_ACTION_OPTIONS,
  buildVoLinePayload,
  voLineSchema,
} from '../../../vo/[id]/config/form.config';

const VoLineModal = ({
  show = false,
  onHide = () => {},
  voId,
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
    resolver: zodResolver(voLineSchema),
    defaultValues: {
      action: 'add',
      boq_line: '',
      new_item_code: '',
      new_item_desc: '',
      quantity: '',
      rate: '',
      amount: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const action = useWatch({ control, name: 'action' }) || 'add';
  const quantity = useWatch({ control, name: 'quantity' });
  const rate = useWatch({ control, name: 'rate' });

  const { options, fetchers } = useDependencyDropdowns(
    variationOrderApi.getUtils,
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
        action: activeLine.action || 'add',
        boq_line: activeLine.boq_line ? String(activeLine.boq_line) : '',
        new_item_code: activeLine.new_item_payload?.code || '',
        new_item_desc: activeLine.new_item_payload?.description || '',
        quantity:
          activeLine.quantity != null ? Number(activeLine.quantity).toFixed(3) : '',
        rate: activeLine.rate != null ? Number(activeLine.rate).toFixed(3) : '',
        amount:
          activeLine.amount != null ? Number(activeLine.amount).toFixed(3) : '',
      });
    } else {
      reset({
        action: 'add',
        boq_line: '',
        new_item_code: '',
        new_item_desc: '',
        quantity: '',
        rate: '',
        amount: '',
      });
    }
  }, [show, activeLine, reset]);

  // Auto-calculate amount with fixed-point erpMoney whenever quantity & rate are set
  useEffect(() => {
    if (!show) return;
    if (
      quantity !== '' &&
      quantity != null &&
      rate !== '' &&
      rate != null &&
      !Number.isNaN(Number(quantity)) &&
      !Number.isNaN(Number(rate))
    ) {
      setValue('amount', erpMoney.multiply(quantity, rate, 3), {
        shouldDirty: false,
      });
    }
  }, [show, quantity, rate, setValue]);

  const handleValidSubmit = async (vals) => {
    const payload = buildVoLinePayload(vals);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      if (activeLine?.id) {
        await variationOrderApi.updateLine(activeLine.id, payload);
        showToast('Variation order line updated.', 'success');
      } else {
        await variationOrderApi.addLine(voId, payload);
        showToast('Variation order line added.', 'success');
      }
      onSaved?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save VO line.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={activeLine ? 'Edit VO Line' : 'Add VO Line'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={activeLine ? 'Update Line' : 'Add Line'}
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Action <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="action"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={VO_LINE_ACTION_OPTIONS}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select Action"
                showIcon={false}
              />
            )}
          />
        </Col>

        {action !== 'new_item' ? (
          <Col md={6}>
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
                  placeholder="Select BOQ Line"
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
        ) : (
          <>
            <Col md={6}>
              <RHFTextInput
                name="new_item_code"
                label="New Item Code"
                required
                placeholder="e.g. ITEM-001"
              />
            </Col>
            <Col md={12}>
              <RHFTextarea
                name="new_item_desc"
                label="New Item Description"
                rows={2}
                placeholder="Enter item description"
              />
            </Col>
          </>
        )}

        <Col md={4}>
          <RHFNumberInput name="quantity" label="Quantity" step="0.001" />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="rate" label="Rate" step="0.001" />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="amount" label="Amount" step="0.001" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default VoLineModal;
