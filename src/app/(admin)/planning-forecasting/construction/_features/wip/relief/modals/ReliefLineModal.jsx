'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import { wipApi } from '../../../../utils/wipApi';
import {
  buildReliefLinePayload,
  reliefLineSchema,
} from '../../../../wip-relief/[id]/config/form.config';

const ReliefLineModal = ({
  show = false,
  onHide = () => {},
  reliefId,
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
    resolver: zodResolver(reliefLineSchema),
    defaultValues: {
      cost_center: '',
      item_category: '',
      amount_base: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const { data: utilsRes } = useQuery({
    queryKey: ['construction-wip-relief-line-utils', resolvedCompany],
    enabled: Boolean(show && resolvedCompany),
    staleTime: 60_000,
    queryFn: () =>
      wipApi.wipReliefUtils({
        company_id: resolvedCompany,
        cost_center: 'true',
        item_category: 'true',
      }),
  });

  const costCenterOptions = useMemo(
    () =>
      (utilsRes?.cost_center?.results || []).map((c) => ({
        value: String(c.id),
        label: c.cost_center_name,
      })),
    [utilsRes]
  );

  const itemCategoryOptions = useMemo(
    () =>
      (utilsRes?.item_category?.results || []).map((c) => ({
        value: String(c.id),
        label: `${c.name} (${c.code})`,
      })),
    [utilsRes]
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
        cost_center: activeLine.cost_center ? String(activeLine.cost_center) : '',
        item_category: activeLine.item_category
          ? String(activeLine.item_category)
          : '',
        amount_base:
          activeLine.amount_base != null ? String(activeLine.amount_base) : '',
      });
    } else {
      reset({
        cost_center: '',
        item_category: '',
        amount_base: '',
      });
    }
  }, [show, activeLine, reset]);

  const handleValidSubmit = async (vals) => {
    const payload = buildReliefLinePayload(vals);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      if (activeLine?.id) {
        await wipApi.updateReliefLine(activeLine.id, payload);
        showToast('Relief line updated.', 'success');
      } else {
        await wipApi.addReliefLine(reliefId, payload);
        showToast('Relief line added.', 'success');
      }
      onSaved?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save relief line.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={activeLine ? 'Edit Relief Line' : 'Add Relief Line'}
      size="md"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={activeLine ? 'Update Line' : 'Add Line'}
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={12}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Cost Center
          </Form.Label>
          <Controller
            control={control}
            name="cost_center"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={costCenterOptions}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select cost center (optional)"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={12}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Item Category <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="item_category"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={itemCategoryOptions}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select item category"
                showIcon={false}
              />
            )}
          />
          {errors.item_category?.message && (
            <div className="text-danger fs-11 mt-1">
              {errors.item_category.message}
            </div>
          )}
        </Col>
        <Col md={12}>
          <RHFNumberInput
            name="amount_base"
            label="Amount"
            required
            step="0.001"
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default ReliefLineModal;
