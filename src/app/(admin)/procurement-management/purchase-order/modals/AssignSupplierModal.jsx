'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from 'react-bootstrap';
import { CrudModal, RHFDropdown, showToast } from '@/core';
import { ASSIGN_SUPPLIER_SCHEMA } from '../config/form.config';
import { purchaseOrderApi } from '../utils/purchaseOrderApi';

const AssignSupplierModal = ({
  show = false,
  onHide = () => {},
  record = null,
  onSuccess = null,
}) => {
  const companyId =
    record?.company || record?.company_id || record?.company_obj?.id || '';

  const form = useForm({
    resolver: zodResolver(ASSIGN_SUPPLIER_SCHEMA),
    defaultValues: {
      supplier_id: record?.supplier ? String(record.supplier) : '',
    },
  });

  useEffect(() => {
    if (!show) return;
    form.reset({
      supplier_id: record?.supplier ? String(record.supplier) : '',
    });
  }, [show, record, form]);

  const handleSubmit = async (values) => {
    if (!record?.id) return;
    await purchaseOrderApi.assignSupplier(record.id, {
      supplier_id: values.supplier_id,
    });
    showToast('Supplier assigned to purchase order.', 'success');
    onSuccess?.();
    onHide?.();
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Assign Supplier — ${record?.po_no || ''}`}
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={form.formState.isSubmitting}
      submitLabel="Assign Supplier"
    >
      <Alert variant="info" className="fs-13 mb-3">
        Purchase Order <strong>{record?.po_no}</strong> is awaiting approval
        without a designated supplier. Assign the fulfilling vendor before final
        approval.
      </Alert>

      <RHFDropdown
        name="supplier_id"
        label="Supplier"
        type="erp_proc_po_supplier"
        params={{ company_id: companyId }}
        placeholder="Select supplier..."
        required
      />
    </CrudModal>
  );
};

export default AssignSupplierModal;
