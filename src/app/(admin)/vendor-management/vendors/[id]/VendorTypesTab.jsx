'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  ActionConfirmModal,
  AppButton,
  CrudSubTable,
  showToast,
  useModal,
} from '@/core';
import TypeAssignModal from '../modals/TypeAssignModal';
import { useVendorTypeAssignmentTableConfig } from '../hooks/useVendorTypeAssignmentTableConfig';
import { VENDOR_TYPES_TAB_CONFIG } from '../config/module.config';
import { vendorCrudApi } from '../utils/vendorApi';

const VendorTypesTab = ({
  vendorId,
  companyId = '',
  assignments = [],
  can = {},
  onChanged,
}) => {
  const [selected, setSelected] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const assignModal = useModal();
  const removeConfirm = useModal();

  const canManage = Boolean(can?.update);

  const handleEdit = useCallback(
    (record) => {
      setSelected(record);
      assignModal.show();
    },
    [assignModal]
  );

  const handleDeleteRequest = useCallback(
    (record) => {
      setSelected(record);
      removeConfirm.show();
    },
    [removeConfirm]
  );

  const handleRemoveConfirm = async () => {
    if (!selected?.id) return;
    setSubmitting(true);
    try {
      await vendorCrudApi.removeType(vendorId, companyId, selected.id);
      showToast('Vendor type unassigned', 'success');
      removeConfirm.hide();
      setSelected(null);
      onChanged?.();
    } catch (err) {
      showToast(err.message || 'Failed to remove vendor type', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const { columns } = useVendorTypeAssignmentTableConfig();

  const rowActions = useMemo(
    () =>
      canManage
        ? [
            {
              key: 'edit',
              label: 'Edit Attributes',
              icon: 'solar:pen-2-broken',
              variant: 'soft-warning',
              onClick: handleEdit,
            },
            {
              key: 'delete',
              label: 'Unassign Type',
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
      canManage ? (
        <AppButton
          variant="soft-primary"
          size="sm"
          icon="solar:add-circle-broken"
          onClick={() => {
            setSelected(null);
            assignModal.show();
          }}
        >
          Assign Type
        </AppButton>
      ) : null,
    [canManage, assignModal]
  );

  return (
    <>
      <CrudSubTable
        tableKey="vendor_type_assignments"
        title="Assigned Vendor Types"
        titleIcon={VENDOR_TYPES_TAB_CONFIG.icon}
        data={assignments}
        columns={columns}
        rowActions={rowActions}
        headerActions={headerActions}
        searchable={VENDOR_TYPES_TAB_CONFIG.searchable}
        searchPlaceholder={VENDOR_TYPES_TAB_CONFIG.searchPlaceholder}
        searchKeys={VENDOR_TYPES_TAB_CONFIG.searchKeys}
        defaultPageSize={VENDOR_TYPES_TAB_CONFIG.defaultPageSize}
        showIndex={false}
        syncUrl={false}
        colProps={false}
        emptyText={VENDOR_TYPES_TAB_CONFIG.emptyText}
        guideId="vendors/detail.types-table"
      />

      <TypeAssignModal
        show={assignModal.open}
        onHide={() => {
          assignModal.hide();
          setSelected(null);
        }}
        vendorId={vendorId}
        companyId={companyId}
        assignment={selected}
        onSaved={() => {
          assignModal.hide();
          setSelected(null);
          onChanged?.();
        }}
      />

      <ActionConfirmModal
        show={removeConfirm.open}
        onHide={() => {
          removeConfirm.hide();
          setSelected(null);
        }}
        onConfirm={handleRemoveConfirm}
        actionName="Unassign"
        variant="danger"
        icon="solar:close-circle-broken"
        message="Remove this vendor type from the vendor?"
        itemName={selected?.vendor_type_name}
        submitting={submitting}
      />
    </>
  );
};

export default VendorTypesTab;
