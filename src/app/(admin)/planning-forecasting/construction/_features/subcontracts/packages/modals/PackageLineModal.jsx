'use client';

import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDropdown,
  RHFNumberInput,
  RHFTextInput,
  erpMoney,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { subcontractPackageApi } from '../../../../utils/constructionApi';
import {
  buildPackageLinePayload,
  packageLineSchema,
} from '../../../../packages/[id]/config/form.config';

const PackageLineModal = ({
  show = false,
  onHide = () => {},
  packageId,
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
    resolver: zodResolver(packageLineSchema),
    defaultValues: {
      boq_line: '',
      description: '',
      quantity: '',
      sub_rate: '',
      client_rate: '',
      amount: '',
      unit: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = form;

  const quantity = useWatch({ control, name: 'quantity' });
  const subRate = useWatch({ control, name: 'sub_rate' });
  const modalCompanyId = show ? resolvedCompany : '';
  const modalProject = show ? project || '' : '';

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
        boq_line:
          activeLine.boq_line?.id || activeLine.boq_line
            ? String(activeLine.boq_line?.id || activeLine.boq_line)
            : '',
        description: activeLine.description || '',
        quantity:
          activeLine.quantity != null
            ? Number(activeLine.quantity).toFixed(3)
            : '',
        sub_rate:
          activeLine.sub_rate != null
            ? Number(activeLine.sub_rate).toFixed(3)
            : '',
        client_rate:
          activeLine.client_rate != null
            ? Number(activeLine.client_rate).toFixed(3)
            : '',
        amount:
          activeLine.amount != null ? Number(activeLine.amount).toFixed(3) : '',
        unit:
          activeLine.unit?.id || activeLine.unit
            ? String(activeLine.unit?.id || activeLine.unit)
            : '',
      });
    } else {
      reset({
        boq_line: '',
        description: '',
        quantity: '',
        sub_rate: '',
        client_rate: '',
        amount: '',
        unit: '',
      });
    }
  }, [show, activeLine, reset]);

  useEffect(() => {
    if (!show) return;
    if (
      quantity !== '' &&
      quantity != null &&
      subRate !== '' &&
      subRate != null &&
      !Number.isNaN(Number(quantity)) &&
      !Number.isNaN(Number(subRate))
    ) {
      setValue('amount', erpMoney.multiply(quantity, subRate, 3), {
        shouldDirty: false,
      });
    }
  }, [show, quantity, subRate, setValue]);

  const handleValidSubmit = async (vals) => {
    const payload = buildPackageLinePayload(vals);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      if (activeLine?.id) {
        await subcontractPackageApi.updateLine(activeLine.id, payload);
        showToast('Package BOQ line updated.', 'success');
      } else {
        await subcontractPackageApi.addLine(packageId, payload);
        showToast('Package BOQ line added.', 'success');
      }
      onSaved?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save line.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={activeLine ? 'Edit Package BOQ Line' : 'Add Package BOQ Line'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={activeLine ? 'Update Line' : 'Add Line'}
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextInput
            name="description"
            label="Description"
            required
            placeholder="Enter item description"
          />
        </Col>
        <Col md={12}>
          <RHFDropdown
            name="boq_line"
            type="construction_pkg_boq_line"
            label="Link BOQ Line (optional)"
            utilsApi={subcontractPackageApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany={false}
            apiKey="boq_line"
            searchParam="boq_line_search"
            dependencies={{ project_code: modalProject }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey={(item) => `${item.code} — ${item.item_name}`}
            placeholder="Select BOQ line"
            disabledPlaceholder="No project on package"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="quantity" label="Quantity" step="0.001" />
        </Col>
        <Col md={4}>
          <RHFDropdown
            name="unit"
            type="construction_pkg_uom"
            label="Unit"
            utilsApi={subcontractPackageApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="uom"
            valueKey="id"
            labelKey={(item) => `${item.name} (${item.symbol})`}
            placeholder="Select Unit"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="amount"
            label="Amount (Auto-calculated)"
            step="0.001"
            disabled
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="sub_rate" label="Sub Rate" step="0.001" />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="client_rate" label="Client Rate" step="0.001" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default PackageLineModal;
