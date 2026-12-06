'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFSearchableDropdown,
  UniversalSearchableDropdown,
  showToast,
} from '@/core';
import { vendorCrudApi, vendorTypeApi } from '../utils/vendorApi';
import { assignTypeSchema } from '../config/form.config';

/**
 * Assign a vendor type (or edit an existing assignment's dynamic attributes).
 * `assign-type` is an upsert on the backend, so one modal covers both.
 */
const TypeAssignModal = ({
  show = false,
  onHide,
  vendorId,
  companyId = '',
  assignment = null,
  onSaved,
  guideId = 'vendors/detail.assign-type',
}) => {
  const isEdit = Boolean(assignment);

  const [typeOptions, setTypeOptions] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [values, setValues] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(assignTypeSchema),
    defaultValues: { vendor_type: '' },
  });

  const selectedTypeId = form.watch('vendor_type');

  useEffect(() => {
    if (!show || !companyId) return;
    let cancelled = false;
    (async () => {
      try {
        const types = await vendorTypeApi.dropdown(companyId);
        if (!cancelled) setTypeOptions(Array.isArray(types) ? types : []);
      } catch (err) {
        showToast(err.message || 'Failed to load vendor types', 'danger');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [show, companyId]);

  useEffect(() => {
    if (!show) return;
    if (isEdit && assignment) {
      form.reset({ vendor_type: String(assignment.vendor_type) });
      setAttributes(assignment.attributes || []);
      setValues(assignment.values || {});
    } else {
      form.reset({ vendor_type: '' });
      setAttributes([]);
      setValues({});
    }
  }, [show, isEdit, assignment, form]);

  const loadTypeAttributes = useCallback(
    async (typeId) => {
      if (!typeId || !companyId || isEdit) return;
      setValues({});
      setAttributes([]);
      try {
        const detail = await vendorTypeApi.getById(typeId, { company_id: companyId });
        setAttributes(detail?.attributes || []);
      } catch (err) {
        showToast(err.message || 'Failed to load attributes', 'danger');
      }
    },
    [companyId, isEdit]
  );

  useEffect(() => {
    if (!show || isEdit) return;
    if (selectedTypeId) {
      loadTypeAttributes(selectedTypeId);
    } else {
      setAttributes([]);
      setValues({});
    }
  }, [show, isEdit, selectedTypeId, loadTypeAttributes]);

  const typeOpts = useMemo(
    () => typeOptions.map((t) => ({ value: String(t.id), label: `${t.name} (${t.code})` })),
    [typeOptions]
  );

  const setVal = (key, v) => setValues((prev) => ({ ...prev, [key]: v }));

  const renderAttr = (attr) => {
    const value = values[attr.key] ?? '';
    if (attr.data_type === 'BOOLEAN') {
      return (
        <Form.Check
          checked={Boolean(values[attr.key])}
          onChange={(e) => setVal(attr.key, e.target.checked)}
        />
      );
    }
    if (attr.data_type === 'SELECT' || attr.data_type === 'MULTISELECT') {
      const opts = (attr.options || []).map((o) => ({ value: o, label: String(o) }));
      return (
        <UniversalSearchableDropdown
          options={opts}
          value={value}
          isMulti={attr.data_type === 'MULTISELECT'}
          onChange={(e) => setVal(attr.key, e.target.value)}
          placeholder="Select..."
          showIcon={false}
        />
      );
    }
    const type = attr.data_type === 'NUMBER' ? 'number' : attr.data_type === 'DATE' ? 'date' : 'text';
    return (
      <Form.Control
        type={type}
        value={value}
        onChange={(e) => setVal(attr.key, e.target.value)}
      />
    );
  };

  const handleValidSubmit = async (formData) => {
    for (const attr of attributes) {
      const v = values[attr.key];
      const isEmpty =
        v === undefined || v === '' || v === null || (Array.isArray(v) && v.length === 0);
      if (attr.is_required && isEmpty) {
        showToast(`"${attr.label}" is required`, 'warning');
        return;
      }
    }

    setSubmitting(true);
    try {
      await vendorCrudApi.assignType(vendorId, companyId, {
        vendor_type: formData.vendor_type,
        values,
      });
      showToast(isEdit ? 'Attributes updated' : 'Vendor type assigned', 'success');
      onSaved?.();
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Type Attributes' : 'Assign Vendor Type'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save' : 'Assign'}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFSearchableDropdown
            name="vendor_type"
            label="Vendor Type"
            options={typeOpts}
            placeholder="Select a vendor type..."
            disabled={isEdit}
            required
          />
        </Col>
        {attributes.map((attr) => (
          <Col md={6} key={attr.id}>
            <Form.Label className="fs-12">
              {attr.label}
              {attr.is_required && <span className="text-danger"> *</span>}
            </Form.Label>
            {renderAttr(attr)}
          </Col>
        ))}
        {selectedTypeId && attributes.length === 0 && (
          <Col md={12}>
            <div className="text-muted fs-12">This type has no additional attributes.</div>
          </Col>
        )}
      </Row>
    </CrudModal>
  );
};

export default TypeAssignModal;
