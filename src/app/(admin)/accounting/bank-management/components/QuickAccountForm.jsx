'use client';

import React, { useState } from 'react';
import { Form, Row, Col, Alert } from 'react-bootstrap';
import { AppButton, IconifyIcon, UniversalSearchableDropdown } from '@/core';
import AssetAccountPicker from './AssetAccountPicker';
import { accountApi } from '../../chart-of-accounts/utils/accountApi';
import { readDropdownVal } from '../../_shared/accountingApiUtils';

const NORMAL_BALANCE_OPTIONS = [
  { value: 'DEBIT', label: 'Debit' },
  { value: 'CREDIT', label: 'Credit' },
];

/**
 * Inline (non-modal) soft-create of a cash/ledger ASSET account, rendered inside
 * the Bank Account modal — so there is no stacked modal (and no stacked-modal
 * blur). The new account is nested under a chosen ASSET parent, so its type and
 * COA-entity context inherit from the parent and its code auto-generates. On
 * success the created account is returned via `onCreated`.
 *
 * NOTE: this lives inside the outer <Form>, so all buttons are type="button" and
 * Enter is intercepted to avoid submitting the parent bank-account form.
 */
const QuickAccountForm = ({ companyId, onCreated, onCancel, showAlert }) => {
  const [parent, setParent] = useState(null); // full ASSET account object
  const [name, setName] = useState('');
  const [normalBalance, setNormalBalance] = useState('DEBIT');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = Boolean(parent?.id && name.trim() && !submitting);

  const handleCreate = async () => {
    if (!parent?.id || !name.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        code: '', // auto-generated server-side
        name: name.trim(),
        account_type: parent.account_type, // ASSET (inherited from parent)
        normal_balance: normalBalance,
        parent: parent.id,
        description: description.trim(),
        is_active: isActive,
        company: companyId,
      };
      if (parent.coa_entity_id) {
        payload.coa_entity_type = parent.coa_entity_type || '';
        payload.coa_entity_id = parent.coa_entity_id;
      }
      const res = await accountApi.create(payload);
      const created = res?.data ?? res;
      if (!created?.id) throw new Error('Account was created but no id was returned.');
      showAlert?.('Account created', 'success');
      onCreated?.({ id: created.id, code: created.code || '', name: created.name || name.trim() });
    } catch (err) {
      setError(err.message || 'Failed to create account');
    } finally {
      setSubmitting(false);
    }
  };

  const onEnter = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCreate();
    }
  };

  return (
    <div className="border rounded p-3 mt-2 bg-light-subtle">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="fw-semibold d-inline-flex align-items-center gap-1">
          <IconifyIcon icon="solar:add-square-broken" className="text-primary" /> New Cash / Ledger Account
        </span>
        <AppButton variant="link" size="sm" type="button" className="text-muted p-0" onClick={onCancel} title="Cancel">
          <IconifyIcon icon="solar:close-circle-broken" />
        </AppButton>
      </div>

      {error && (
        <Alert variant="danger" className="py-2">
          {error}
        </Alert>
      )}

      <Row className="g-3">
        <Col md={12}>
          <AssetAccountPicker
            companyId={companyId}
            value={parent}
            label="Create under (parent ASSET account)"
            required
            includeHeaders
            onChange={setParent}
          />
          <small className="text-muted">
            Type is inherited and the account code is generated automatically.
          </small>
        </Col>

        <Col md={6}>
          <Form.Label>
            Account Name <span className="text-danger">*</span>
          </Form.Label>
          <Form.Control
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={onEnter}
            placeholder="e.g., HBL Operating Account"
            maxLength={255}
          />
        </Col>
        <Col md={3}>
          <Form.Label>Account Type</Form.Label>
          <Form.Control
            value={parent ? parent.account_type || 'ASSET' : 'ASSET'}
            readOnly
            plaintext={false}
            disabled
          />
        </Col>
        <Col md={3}>
          <UniversalSearchableDropdown
            label="Normal Balance"
            options={NORMAL_BALANCE_OPTIONS}
            value={normalBalance}
            onChange={(e) => setNormalBalance(readDropdownVal(e) || 'DEBIT')}
            showIcon={false}
            isClearable={false}
          />
        </Col>

        <Col md={12}>
          <Form.Label>Description</Form.Label>
          <Form.Control
            as="textarea"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
          />
        </Col>
        <Col md={12}>
          <Form.Check
            type="checkbox"
            id="quick-account-active"
            label="Active account (can be used in transactions)"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
        </Col>
      </Row>

      <div className="d-flex justify-content-end gap-2 mt-3">
        <AppButton
          variant="light"
          size="sm"
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="d-inline-flex align-items-center gap-1"
        >
          <IconifyIcon icon="solar:close-circle-broken" className="fs-14" /> Cancel
        </AppButton>
        <AppButton
          variant="primary"
          size="sm"
          type="button"
          onClick={handleCreate}
          disabled={!canSubmit}
          className="d-inline-flex align-items-center gap-1"
        >
          <IconifyIcon icon="solar:diskette-broken" className="fs-14" />{' '}
          {submitting ? 'Creating…' : 'Create & Select'}
        </AppButton>
      </div>
    </div>
  );
};

export default QuickAccountForm;
