'use client';

import { useCallback, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import {
  ActionConfirmModal,
  CrudDetailsPage,
  CrudFormModal,
  handleFormError,
  showToast,
  useModal,
} from '@/core';
import { allAssetRequestApi } from '../utils/allAssetRequestApi';
import { ALL_ASSET_REQUESTS_CONFIG } from '../config/module.config';
import { ALL_ASSET_REQUESTS_DETAIL_CONFIG } from '../config/detail.config';
import { ASSET_ASSIGN_FORM_CONFIG } from '../config/form.config';

export default function AllAssetRequestDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const assignModal = useModal();
  const removeModal = useModal();
  const [submitting, setSubmitting] = useState(false);

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ALL_ASSET_REQUESTS_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/all-asset-requests?${qs}`
        : '/asset-management/all-asset-requests',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      {
        key: 'assign',
        label: 'Assign Asset',
        icon: 'solar:box-broken',
        variant: 'primary',
        permission: 'assign',
        visibleWhen: (record) =>
          String(record?.status || '').toUpperCase() === 'APPROVED' &&
          String(record?.asset_assignment?.status || '').toUpperCase() === 'WAITING FOR STOCK',
      },
      {
        key: 'removeAssignment',
        label: 'Remove Assignment',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'outline-danger',
        permission: 'delete',
        visibleWhen: (record) => record?.can_remove_assignment === true,
      },
      { key: 'history' },
    ],
    []
  );

  const customHandlers = useMemo(
    () => ({
      assign: assignModal.show,
      removeAssignment: removeModal.show,
    }),
    [assignModal.show, removeModal.show]
  );

  const handleAssignSubmit = useCallback(
    async (record, payload, form, reload) => {
      setSubmitting(true);
      try {
        await allAssetRequestApi.assign(record?.id || id, payload);
        showToast('Asset assigned to request successfully.', 'success');
        assignModal.hide();
        await reload?.();
      } catch (err) {
        handleFormError(err, form, 'Failed to assign asset.');
      } finally {
        setSubmitting(false);
      }
    },
    [assignModal, id]
  );

  const handleRemoveAssignment = useCallback(
    async (record, reload) => {
      const assignmentId = record?.asset_assignment?.assignment_id;
      if (!assignmentId) return;
      setSubmitting(true);
      try {
        await allAssetRequestApi.remove(assignmentId);
        showToast('Asset assignment removed successfully.', 'success');
        removeModal.hide();
        await reload?.();
      } catch (err) {
        showToast(err?.message || 'Failed to remove asset assignment.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [removeModal]
  );

  return (
    <CrudDetailsPage
      config={ALL_ASSET_REQUESTS_CONFIG}
      detailConfig={detailConfig}
      api={allAssetRequestApi}
      recordId={id}
      actions={actions}
      customHandlers={customHandlers}
      extraModals={({ record, reload }) => (
        <>
          <CrudFormModal
            show={assignModal.open}
            onHide={() => !submitting && assignModal.hide()}
            formConfig={ASSET_ASSIGN_FORM_CONFIG}
            record={record}
            isEdit={false}
            title="Assign Asset to Request"
            icon="solar:box-broken"
            submitLabel="Assign Asset"
            onSubmit={(payload, form) => handleAssignSubmit(record, payload, form, reload)}
            submitting={submitting}
            guideId="all-asset-requests/detail.assign"
          />

          <ActionConfirmModal
            show={removeModal.open}
            onHide={() => !submitting && removeModal.hide()}
            onConfirm={() => handleRemoveAssignment(record, reload)}
            title="Remove Asset Assignment"
            variant="danger"
            actionName="Remove Assignment"
            submitting={submitting}
            message={`Are you sure you want to remove "${record?.asset_assignment?.asset_name || 'this assigned asset'}" from this request? The asset will become idle and available in stock again.`}
          />
        </>
      )}
    />
  );
}
