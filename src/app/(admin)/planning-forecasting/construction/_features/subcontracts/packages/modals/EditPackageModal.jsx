'use client';

import { useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useSearchParams } from 'next/navigation';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { ceilTo3Decimals } from '@/utils/numberFormatter';
import { subcontractPackageApi } from '../../utils/subcontractApi';
import {
  buildPackageUpdatePayload,
  packageEditSchema,
} from '../../../../packages/[id]/config/form.config';

const EditPackageModal = ({
  show = false,
  onHide = () => {},
  detail = null,
  record = null,
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
}) => {
  const activeDoc = record || detail || null;
  const searchParams = useSearchParams();
  const resolvedCompany =
    searchParams.get('company_id') || activeDoc?.company || '';

  const form = useForm({
    resolver: zodResolver(packageEditSchema),
    defaultValues: {
      title: '',
      execution_mode: 'subcontract',
      subcontractor: '',
      package_value: '',
      currency: '',
      retention_pct: '',
      advance_pct: '',
      advance_recovery_pct: '',
      is_back_to_back: false,
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const executionMode =
    useWatch({ control, name: 'execution_mode' }) || 'subcontract';

  const { options } = useDependencyDropdowns(
    subcontractPackageApi.getUtils,
    {
      company: {
        value: show ? resolvedCompany : '',
        queryParamKey: 'company_id',
      },
      currency: {
        dependsOn: 'company',
        apiKey: 'currency',
        queryParamKey: 'company_id',
        searchParam: 'currency_search',
        valueKey: 'id',
        labelKey: (item) => `${item.currency_name} (${item.currency_code})`,
      },
      execution_mode: {
        dependsOn: 'company',
        apiKey: 'static',
        responseKey: 'execution_mode',
      },
      subcontractor: {
        dependsOn: 'company',
        apiKey: 'vendor',
        queryParamKey: 'company_id',
        searchParam: 'vendor_search',
        valueKey: 'id',
        labelKey: (item) => {
          const name = item.supplier_name || item.name || '';
          const code = item.vendor_code || '';
          if (name && code) return `${name} - ${code}`;
          return (
            name ||
            code ||
            `Vendor (${item.id ? String(item.id).substring(0, 8) : ''})`
          );
        },
      },
    },
    { syncUrl: false }
  );

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show || !activeDoc?.id) {
      initializedKeyRef.current = null;
      return;
    }
    const key = `edit:${activeDoc.id}:${activeDoc.updated_at || ''}`;
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;

    reset({
      title: activeDoc.title || '',
      execution_mode: activeDoc.execution_mode || 'subcontract',
      subcontractor: activeDoc.subcontractor?.id
        ? String(activeDoc.subcontractor.id)
        : activeDoc.subcontractor
          ? String(activeDoc.subcontractor)
          : '',
      package_value:
        activeDoc.package_value != null
          ? ceilTo3Decimals(activeDoc.package_value).toFixed(3)
          : '',
      currency: activeDoc.currency ? String(activeDoc.currency) : '',
      retention_pct:
        activeDoc.retention_pct != null
          ? Number(activeDoc.retention_pct).toFixed(2)
          : '',
      advance_pct:
        activeDoc.advance_pct != null
          ? Number(activeDoc.advance_pct).toFixed(2)
          : '',
      advance_recovery_pct:
        activeDoc.advance_recovery_pct != null
          ? Number(activeDoc.advance_recovery_pct).toFixed(2)
          : '',
      is_back_to_back: Boolean(activeDoc.is_back_to_back),
    });
  }, [show, activeDoc, reset]);

  const handleValidSubmit = async (vals) => {
    const payload = buildPackageUpdatePayload(vals);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      await subcontractPackageApi.update(activeDoc.id, payload);
      showToast('Package updated successfully.', 'success');
      onSaved?.();
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to update package.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit Subcontract Package — ${activeDoc?.package_no || ''}`}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Save Changes"
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFTextInput
            name="title"
            label="Title"
            required
            placeholder="Enter package title"
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Execution Mode
          </Form.Label>
          <Controller
            control={control}
            name="execution_mode"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.execution_mode || []}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select Mode"
                showIcon={false}
                valueKey="id"
                labelKey="name"
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Subcontractor{' '}
            {executionMode === 'subcontract' && (
              <span className="text-danger">*</span>
            )}
          </Form.Label>
          <Controller
            control={control}
            name="subcontractor"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.subcontractor || []}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select subcontractor"
                disabled={executionMode !== 'subcontract'}
                showIcon={false}
              />
            )}
          />
          {errors.subcontractor?.message && (
            <div className="text-danger fs-11 mt-1">
              {errors.subcontractor.message}
            </div>
          )}
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="package_value"
            label="Package Value"
            required
            step="0.001"
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">Currency</Form.Label>
          <Controller
            control={control}
            name="currency"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.currency || []}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select Currency"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="retention_pct" label="Retention %" step="0.01" />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="advance_pct" label="Advance %" step="0.01" />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="advance_recovery_pct"
            label="Adv. Recovery %"
            step="0.01"
          />
        </Col>
        <Col md={12}>
          <RHFSwitch name="is_back_to_back" label="Back-to-back package" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default EditPackageModal;
