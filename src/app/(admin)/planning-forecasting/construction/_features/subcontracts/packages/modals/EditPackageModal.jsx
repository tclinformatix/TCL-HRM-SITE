'use client';

import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useSearchParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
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
    formState: { isSubmitting },
  } = form;

  const executionMode =
    useWatch({ control, name: 'execution_mode' }) || 'subcontract';
  const modalCompanyId = show ? resolvedCompany : '';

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
          <RHFDropdown
            name="execution_mode"
            type="construction_pkg_execution_mode"
            label="Execution Mode"
            utilsApi={subcontractPackageApi.getUtils}
            isStatic
            responseKey="execution_mode"
            valueKey="id"
            labelKey="name"
            placeholder="Select Mode"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="subcontractor"
            type="construction_pkg_vendor"
            label="Subcontractor"
            utilsApi={subcontractPackageApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="vendor"
            searchParam="vendor_search"
            valueKey="id"
            labelKey={(item) => {
              const name = item.supplier_name || item.name || '';
              const code = item.vendor_code || '';
              if (name && code) return `${name} - ${code}`;
              return (
                name ||
                code ||
                `Vendor (${item.id ? String(item.id).substring(0, 8) : ''})`
              );
            }}
            placeholder="Select subcontractor"
            disabled={executionMode !== 'subcontract'}
            required={executionMode === 'subcontract'}
            showIcon={false}
          />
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
          <RHFDropdown
            name="currency"
            type="construction_pkg_currency"
            label="Currency"
            utilsApi={subcontractPackageApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="currency"
            searchParam="currency_search"
            valueKey="id"
            labelKey={(item) => `${item.currency_name} (${item.currency_code})`}
            placeholder="Select Currency"
            showIcon={false}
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
