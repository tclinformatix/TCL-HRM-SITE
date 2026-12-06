'use client';

import { useEffect, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFSwitch,
  RHFTextInput,
  RHFTextarea,
  showToast,
} from '@/core';
import { capabilityTypeLabel } from '../utils/helper';
import { vendorCrudApi } from '../utils/vendorApi';
import {
  CAPABILITY_META_DEFAULTS,
  capabilityMetaSchema,
  normalizeCapabilityMetaPayload,
} from '../config/form.config';

/**
 * Edits the sourcing metadata of ONE capability link (price / lead time /
 * preferred / notes / ItemSupplier sync). Targets are tagged from VendorModal.
 */
const CapabilityMetaModal = ({
  show = false,
  onHide,
  vendorId,
  companyId = '',
  capability = null,
  onSaved,
  guideId = 'vendors/detail.capability-meta',
}) => {
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(capabilityMetaSchema),
    defaultValues: CAPABILITY_META_DEFAULTS,
  });

  useEffect(() => {
    if (!show || !capability) return;
    form.reset({
      lead_time_days:
        capability.lead_time_days !== null && capability.lead_time_days !== undefined
          ? String(capability.lead_time_days)
          : '',
      price:
        capability.price !== null && capability.price !== undefined
          ? String(capability.price)
          : '',
      is_preferred: Boolean(capability.is_preferred),
      notes: capability.notes || '',
      sync_to_item_supplier: false,
    });
  }, [show, capability, form]);

  const isItemLike =
    capability?.capability_type === 'ITEM' || capability?.capability_type === 'SERVICE';

  const handleValidSubmit = async (values) => {
    if (!capability) return;
    setSubmitting(true);
    try {
      await vendorCrudApi.updateCapability(
        vendorId,
        companyId,
        normalizeCapabilityMetaPayload(capability, values)
      );
      showToast('Capability updated', 'success');
      onSaved?.();
    } catch (err) {
      showToast(err.message || 'Update failed', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`${capabilityTypeLabel(capability?.capability_type)} — ${
        capability?.target_label || capability?.custom_label || ''
      }`}
      size="md"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Save"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFTextInput
            name="lead_time_days"
            label="Lead time (days)"
            type="number"
            min={0}
            placeholder="e.g. 7"
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="price"
            label="Price"
            type="number"
            step="0.001"
            min={0}
            placeholder="e.g. 1250.00"
          />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="notes"
            label="Notes"
            rows={2}
            placeholder="Sourcing terms, MOQ, delivery remarks..."
          />
        </Col>
        <Col md={12}>
          <RHFSwitch
            name="is_preferred"
            label="Preferred supplier for this target"
          />
        </Col>
        {isItemLike && (
          <Col md={12}>
            <RHFSwitch
              name="sync_to_item_supplier"
              label="Also sync to the item's supplier link (Item ↔ Supplier)"
            />
          </Col>
        )}
      </Row>
    </CrudModal>
  );
};

export default CapabilityMetaModal;
