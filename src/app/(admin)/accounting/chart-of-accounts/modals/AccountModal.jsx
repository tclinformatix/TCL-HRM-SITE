'use client';

import React, { useEffect, useMemo } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  IconifyIcon,
  RHFDropdown,
  RHFSwitch,
  RHFTextInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { accountApi } from '../utils/accountApi';
import {
  BALANCE_TYPE_OPTIONS,
  buildAccountFormSchema,
  getDefaultAccountValues,
  normalizeAccountPayload,
  shouldShowCoaEntityFields,
} from '../config/form.config';

const AccountModal = ({
  show,
  mode = 'create',
  account = null,
  parentAccount = null,
  utilityData = null,
  companyId = '',
  onHide,
  onSave,
  submitting = false,
  error = '',
  uiPermissions = {},
  hasMotherCoa = false,
  totalAccountCount = 0,
  prefilledEntityId = '',
}) => {
  const isEdit = mode === 'edit';
  const isMultiCOA = utilityData?.coa_type === 'MULTIPLE';
  const coaEntityType = utilityData?.coa_entity_type || '';

  const showEntityFields = shouldShowCoaEntityFields({
    mode,
    isMultiCOA,
    account,
    parentAccount,
    hasMotherCoa,
    totalAccountCount,
    prefilledEntityId,
  });

  const inheritedEntity = Boolean(mode === 'create' && parentAccount?.coa_entity_id);

  const schema = useMemo(
    () => buildAccountFormSchema({ mode, showEntityFields, inheritedEntity }),
    [mode, showEntityFields, inheritedEntity]
  );

  const defaultValues = useMemo(
    () =>
      getDefaultAccountValues({
        mode,
        account,
        parentAccount,
        companyId,
        isMultiCOA,
        coaEntityType,
        prefilledEntityId,
      }),
    [mode, account, parentAccount, companyId, isMultiCOA, coaEntityType, prefilledEntityId]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues,
  });

  useEffect(() => {
    if (show) {
      form.reset(defaultValues);
    }
  }, [show, defaultValues, form]);

  const { data: coaEntityRes, isLoading: loadingEntityIds } = useQuery({
    queryKey: ['coa-entity-ids', companyId, coaEntityType],
    enabled: Boolean(show && showEntityFields && coaEntityType && companyId),
    staleTime: 60_000,
    queryFn: () => accountApi.getCoaEntityIds(companyId, coaEntityType),
  });

  const accountTypeOptions = useMemo(
    () =>
      (utilityData?.account_types || ['Asset', 'Liability', 'Equity', 'Revenue', 'Expense']).map(
        (type) => ({
          value: String(type).toUpperCase(),
          label: String(type),
        })
      ),
    [utilityData]
  );

  const watchedEntityId = form.watch('coa_entity_id');

  const entityOptions = useMemo(() => {
    const rawList = Array.isArray(coaEntityRes?.data) ? coaEntityRes.data : [];
    const mapped = rawList.map((entity) => ({
      value: String(entity.id),
      label: entity.name || String(entity.id),
    }));
    if (
      watchedEntityId &&
      !mapped.some((opt) => String(opt.value) === String(watchedEntityId))
    ) {
      mapped.unshift({
        value: String(watchedEntityId),
        label: account?.coa_entity_name || parentAccount?.coa_entity_name || String(watchedEntityId),
      });
    }
    return mapped;
  }, [coaEntityRes, watchedEntityId, account, parentAccount]);

  const isEntityLocked =
    loadingEntityIds ||
    (isEdit && Boolean(account?.coa_entity_id)) ||
    inheritedEntity ||
    (mode === 'create' && Boolean(prefilledEntityId) && prefilledEntityId !== 'MOTHER_COA');

  const isAccountTypeLocked = isEdit || Boolean(parentAccount?.account_type);
  const isCodeDisabled = mode === 'create' || (isEdit && !uiPermissions.canEditAccountCode);

  const handleValidSubmit = async (values) => {
    const payload = normalizeAccountPayload(values, { showEntityFields });
    await onSave?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Account' : 'Create New Account'}
      icon={isEdit ? 'solar:pen-2-broken' : 'solar:add-square-broken'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Update Account' : 'Create Account'}
      guideId={isEdit ? 'chart-of-accounts.edit' : 'chart-of-accounts.create'}
    >
      {error && (
        <Alert variant="danger" className="mb-3">
          <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
          {error}
        </Alert>
      )}

      {parentAccount && (
        <Alert variant="info" className="mb-3">
          <div className="d-flex align-items-start">
            <IconifyIcon icon="solar:folder-bold-duotone" className="me-2 mt-1" />
            <div>
              <strong>Parent Account:</strong> {parentAccount.code} - {parentAccount.name}
              <div className="small text-muted mt-1">
                This account will be created as a child of the parent account.
              </div>
            </div>
          </div>
        </Alert>
      )}

      <Row className="g-3">
        <Col md={6}>
          <RHFTextInput
            control={form.control}
            name="code"
            label="Account Code"
            required={isEdit}
            placeholder="e.g., 1000, 1100, 1110"
            disabled={isCodeDisabled || submitting}
            helpText={
              mode === 'create'
                ? 'Code will be auto-generated on save.'
                : !uiPermissions.canEditAccountCode
                ? "You don't have permission to edit account code."
                : undefined
            }
          />
        </Col>

        <Col md={6}>
          <RHFTextInput
            control={form.control}
            name="name"
            label="Account Name"
            required
            placeholder="e.g., Cash, Bank Account, Sales Revenue"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="account_type"
            label="Account Type"
            required
            options={accountTypeOptions}
            placeholder="Select Type"
            disabled={isAccountTypeLocked || submitting}
            isClearable={false}
            helpText={
              parentAccount?.account_type
                ? 'Inherited from parent account (cannot be changed).'
                : isEdit
                ? 'Account type cannot be changed after creation.'
                : undefined
            }
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="normal_balance"
            label="Balance Type"
            required
            options={BALANCE_TYPE_OPTIONS}
            placeholder="Select Balance Type"
            disabled={submitting}
            isClearable={false}
          />
        </Col>

        {showEntityFields && (
          <>
            <Col md={6}>
              <RHFTextInput
                control={form.control}
                name="coa_entity_type"
                label="COA Entity Type"
                disabled
                helpText={`Entity type: ${coaEntityType || 'N/A'}`}
              />
            </Col>

            <Col md={6}>
              <RHFDropdown
                control={form.control}
                name="coa_entity_id"
                label={coaEntityType || 'COA Entity'}
                required={mode === 'create' && !inheritedEntity}
                options={entityOptions}
                placeholder={loadingEntityIds ? 'Loading...' : `Select ${coaEntityType}`}
                disabled={isEntityLocked || submitting}
                isClearable={false}
                helpText={
                  isEdit && account?.coa_entity_id
                    ? 'Entity ID cannot be changed after creation.'
                    : inheritedEntity
                    ? 'Entity inherited from parent account.'
                    : prefilledEntityId && prefilledEntityId !== 'MOTHER_COA' && !parentAccount
                    ? 'Entity is pre-selected for this section.'
                    : undefined
                }
              />
            </Col>
          </>
        )}

        <Col md={12}>
          <RHFTextarea
            control={form.control}
            name="description"
            label="Description"
            rows={3}
            placeholder="Optional description for this account"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFSwitch
            control={form.control}
            name="is_active"
            label="Active Account"
            disabled={submitting}
            helpText="Inactive accounts cannot be used in transactions."
          />
        </Col>
      </Row>

      {isMultiCOA && !showEntityFields && mode === 'create' && !parentAccount && (
        <Alert variant="info" className="mt-3 mb-0">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
          {totalAccountCount === 0
            ? 'This will be the first account and will serve as the mother COA.'
            : prefilledEntityId === 'MOTHER_COA'
            ? 'Creating a root account in the Mother COA section.'
            : 'This account will inherit entity information from its parent.'}
        </Alert>
      )}

      {isMultiCOA && showEntityFields && mode === 'create' && inheritedEntity && (
        <Alert variant="info" className="mt-3 mb-0">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
          Creating a child account. Entity information is inherited from parent.
        </Alert>
      )}

      {isMultiCOA &&
        showEntityFields &&
        mode === 'create' &&
        prefilledEntityId &&
        prefilledEntityId !== 'MOTHER_COA' && (
          <Alert variant="success" className="mt-3 mb-0">
            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
            Creating a root account in the selected entity COA section.
          </Alert>
        )}

      <Alert variant="info" className="mt-3 mb-0">
        <div className="d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
          <div>
            <strong>Guidelines:</strong>
            <ul className="mb-0 mt-1">
              <li>Account codes should be unique within the company</li>
              <li>Use a hierarchical numbering system (e.g., 1000, 1100, 1110)</li>
              <li>Asset and Expense accounts typically have DEBIT balance</li>
              <li>Liability, Equity, and Revenue accounts typically have CREDIT balance</li>
              <li>Child accounts inherit properties from parent accounts</li>
              {isMultiCOA && totalAccountCount === 0 && (
                <li>First account will be the mother COA for this company</li>
              )}
              {isMultiCOA && totalAccountCount > 0 && hasMotherCoa && (
                <li>Root level accounts require COA entity selection</li>
              )}
            </ul>
          </div>
        </div>
      </Alert>
    </CrudModal>
  );
};

export default AccountModal;
