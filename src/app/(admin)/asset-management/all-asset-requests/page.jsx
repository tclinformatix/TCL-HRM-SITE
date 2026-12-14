'use client';

import { useCallback, useState } from 'react';
import {
  CrudFormModal,
  CrudListPage,
  handleFormError,
  showToast,
  useCrudList,
  useModal,
} from '@/core';
import { allAssetRequestApi } from './utils/allAssetRequestApi';
import { ALL_ASSET_REQUESTS_CONFIG } from './config/module.config';
import { ASSET_ASSIGN_FORM_CONFIG } from './config/form.config';
import { useAllAssetRequestTableConfig } from './hooks/useAllAssetRequestTableConfig';

export default function AllAssetRequestsPage() {
  const crud = useCrudList(ALL_ASSET_REQUESTS_CONFIG, allAssetRequestApi);
  const assignModal = useModal();
  const [assignTarget, setAssignTarget] = useState(null);
  const [assigning, setAssigning] = useState(false);

  const handleOpenAssign = useCallback(
    async (row) => {
      setAssignTarget({
        ...row,
        company: row?.company || crud.company,
      });
      assignModal.show();

      if (row?.id && !row?.sub_category?.id) {
        try {
          const detail = await allAssetRequestApi.getById(row.id, { company_id: crud.company });
          if (detail) {
            setAssignTarget({
              ...detail,
              company: detail?.company_information?.company_pk || detail?.company || crud.company,
            });
          }
        } catch {
          // Non-fatal: list row context remains active
        }
      }
    },
    [assignModal, crud.company]
  );

  const { columns, actions } = useAllAssetRequestTableConfig({
    onAssign: handleOpenAssign,
  });

  const handleCloseAssign = useCallback(() => {
    if (assigning) return;
    assignModal.hide();
    setAssignTarget(null);
  }, [assignModal, assigning]);

  const handleAssignSubmit = useCallback(
    async (payload, form) => {
      if (!assignTarget?.id) return;
      setAssigning(true);
      try {
        await allAssetRequestApi.assign(assignTarget.id, payload);
        showToast('Asset assigned to request successfully.', 'success');
        assignModal.hide();
        setAssignTarget(null);
        crud.refetch();
      } catch (err) {
        handleFormError(err, form, 'Failed to assign asset.');
      } finally {
        setAssigning(false);
      }
    },
    [assignModal, assignTarget, crud]
  );

  return (
    <>
      <CrudListPage
        config={ALL_ASSET_REQUESTS_CONFIG}
        crud={crud}
        columns={columns}
        actions={actions}
        titleIcon="solar:clipboard-list-broken"
        tableTitle="Asset Requests"
        tableProps={{
          rowClassName: 'entity-list-row cursor-pointer',
          selectCompanyText: 'Select A Company To Load Asset Requests.',
        }}
      />

      <CrudFormModal
        show={assignModal.open}
        onHide={handleCloseAssign}
        formConfig={ASSET_ASSIGN_FORM_CONFIG}
        record={assignTarget}
        isEdit={false}
        title="Assign Asset to Request"
        icon="solar:box-broken"
        submitLabel="Assign Asset"
        onSubmit={handleAssignSubmit}
        submitting={assigning}
        guideId="all-asset-requests.assign"
      />
    </>
  );
}
