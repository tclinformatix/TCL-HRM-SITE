'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  ActionConfirmModal,
  AppButton,
  CrudFormModal,
  CrudSubTable,
  IconifyIcon,
  handleFormError,
  showToast,
  useModal,
} from '@/core';
import { useVendorCapabilityTableConfig } from '../hooks/useVendorCapabilityTableConfig';
import { VENDOR_CAPABILITIES_TAB_CONFIG } from '../config/module.config';
import { CAPABILITY_META_FORM_CONFIG } from '../config/form.config';
import { capabilityTypeLabel } from '../utils/helper';
import { vendorCrudApi } from '../utils/vendorApi';

/**
 * Capabilities are tagged from `VendorModal`; this tab maintains each link's
 * sourcing metadata (price, lead time, preferred supplier flag, notes).
 */
const VendorCapabilitiesTab = ({
  vendorId,
  companyId = '',
  capabilities = [],
  can = {},
  onChanged,
  onEditTags,
}) => {
  const [selected, setSelected] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const metaModal = useModal();
  const removeConfirm = useModal();

  const canManage = Boolean(can?.update);

  const handleEdit = useCallback(
    (record) => {
      setSelected(record);
      metaModal.show();
    },
    [metaModal]
  );

  const handleDeleteRequest = useCallback(
    (record) => {
      setSelected(record);
      removeConfirm.show();
    },
    [removeConfirm]
  );

  const handleTogglePreferred = useCallback(
    async (record) => {
      try {
        await vendorCrudApi.updateCapability(vendorId, companyId, {
          capability_id: record.id,
          capability_type: record.capability_type,
          is_preferred: !record.is_preferred,
        });
        onChanged?.();
      } catch (err) {
        showToast(err.message || 'Update failed', 'danger');
      }
    },
    [vendorId, companyId, onChanged]
  );

  const handleSaveMeta = useCallback(
    async (payload, form) => {
      if (!selected) return;
      setSubmitting(true);
      try {
        await vendorCrudApi.updateCapability(vendorId, companyId, payload);
        showToast('Capability updated', 'success');
        metaModal.hide();
        setSelected(null);
        onChanged?.();
      } catch (err) {
        handleFormError(err, form, 'Failed to update capability.');
      } finally {
        setSubmitting(false);
      }
    },
    [selected, vendorId, companyId, metaModal, onChanged]
  );

  const handleRemoveConfirm = async () => {
    if (!selected?.id) return;
    setSubmitting(true);
    try {
      await vendorCrudApi.removeCapability(vendorId, companyId, selected.id);
      showToast('Capability removed', 'success');
      removeConfirm.hide();
      setSelected(null);
      onChanged?.();
    } catch (err) {
      showToast(err.message || 'Remove failed', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const { columns } = useVendorCapabilityTableConfig({
    canUpdate: canManage,
    onTogglePreferred: handleTogglePreferred,
  });

  const rowActions = useMemo(
    () =>
      canManage
        ? [
            {
              key: 'edit',
              label: 'Edit',
              icon: 'solar:pen-2-broken',
              variant: 'soft-warning',
              onClick: handleEdit,
            },
            {
              key: 'delete',
              label: 'Remove',
              icon: 'solar:trash-bin-trash-broken',
              variant: 'soft-danger',
              onClick: handleDeleteRequest,
            },
          ]
        : [],
    [canManage, handleEdit, handleDeleteRequest]
  );

  const headerActions = useMemo(
    () =>
      canManage && onEditTags ? (
        <AppButton
          variant="soft-primary"
          size="sm"
          icon="solar:pen-2-broken"
          onClick={onEditTags}
        >
          Edit Capabilities
        </AppButton>
      ) : null,
    [canManage, onEditTags]
  );

  const metaTitle = selected
    ? `${capabilityTypeLabel(selected.capability_type)} — ${
        selected.target_label || selected.custom_label || ''
      }`
    : 'Edit Capability';

  return (
    <>
      <div className="d-flex align-items-center gap-1 mb-2 text-muted fs-12">
        <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
        <span>Add or remove what this vendor delivers from</span>
        {canManage && onEditTags ? (
          <span
            role="button"
            className="text-primary fw-semibold text-decoration-underline"
            onClick={onEditTags}
          >
            Edit Vendor
          </span>
        ) : (
          <span className="fw-semibold">Edit Vendor</span>
        )}
        <span>. Set price and lead time here.</span>
      </div>

      <CrudSubTable
        tableKey="vendor_capabilities"
        title="Vendor Capabilities"
        titleIcon={VENDOR_CAPABILITIES_TAB_CONFIG.icon}
        data={capabilities}
        columns={columns}
        rowActions={rowActions}
        headerActions={headerActions}
        searchable={VENDOR_CAPABILITIES_TAB_CONFIG.searchable}
        searchPlaceholder={VENDOR_CAPABILITIES_TAB_CONFIG.searchPlaceholder}
        searchKeys={VENDOR_CAPABILITIES_TAB_CONFIG.searchKeys}
        defaultPageSize={VENDOR_CAPABILITIES_TAB_CONFIG.defaultPageSize}
        showIndex={false}
        syncUrl={false}
        colProps={false}
        emptyText={VENDOR_CAPABILITIES_TAB_CONFIG.emptyText}
        guideId="vendors/detail.capabilities-table"
      />

      <CrudFormModal
        show={metaModal.open}
        onHide={() => {
          metaModal.hide();
          setSelected(null);
        }}
        title={metaTitle}
        formConfig={CAPABILITY_META_FORM_CONFIG}
        record={selected}
        isEdit={true}
        onSubmit={handleSaveMeta}
        submitting={submitting}
        guideId="vendors/detail.capability-meta"
      />

      <ActionConfirmModal
        show={removeConfirm.open}
        onHide={() => {
          removeConfirm.hide();
          setSelected(null);
        }}
        onConfirm={handleRemoveConfirm}
        actionName="Remove"
        variant="danger"
        icon="solar:close-circle-broken"
        message="Remove this capability from the vendor?"
        itemName={selected?.target_label || selected?.custom_label}
        submitting={submitting}
      />
    </>
  );
};

export default VendorCapabilitiesTab;
